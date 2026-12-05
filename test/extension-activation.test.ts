import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const clipboard: { text: string } = { text: '' };
const statusBarItems: any[] = [];
const registered: Record<string, (...a: any[]) => any> = {};
let informationMessages: string[] = [];

vi.mock('vscode', () => ({
  window: {
    createStatusBarItem: vi.fn(() => {
      const item = { text: '', tooltip: '', command: '', show: vi.fn(), dispose: vi.fn() };
      statusBarItems.push(item);
      return item;
    }),
    showInformationMessage: vi.fn(async (msg: string) => { informationMessages.push(msg); }),
  },
  StatusBarAlignment: { Right: 2 },
  commands: {
    registerCommand: vi.fn((name: string, cb: any) => { registered[name] = cb; return { dispose: vi.fn() }; }),
  },
  env: { clipboard: { writeText: vi.fn(async (t: string) => { clipboard.text = t; }) } },
}));

import { activate, deactivate } from '../extension/src/extension.js';

describe('extension activation (core-to-extension boundary)', () => {
  let dir: string;
  let storePath: string;
  const oldEnv = { ...process.env };

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'rollbacknote-ext-'));
    storePath = join(dir, 'store.json');
    process.env.ROLLBACKNOTE_STORE = storePath;
    process.env.ROLLBACKNOTE_CHANGE_SIZE = '10';
    process.env.ROLLBACKNOTE_TEST_STATUS = 'pass';
    process.env.ROLLBACKNOTE_ROLLBACK_AVAILABLE = 'true';
    statusBarItems.length = 0;
    informationMessages = [];
    for (const k of Object.keys(registered)) delete registered[k];
    clipboard.text = '';
  });

  afterEach(async () => {
    process.env = { ...oldEnv };
    await rm(dir, { recursive: true, force: true });
  });

  it('activates, shows status bar with risk, and registers commands', async () => {
    const subscriptions: { dispose(): unknown }[] = [];
    await activate({ subscriptions });
    expect(statusBarItems).toHaveLength(1);
    expect(statusBarItems[0].text).toContain('RollbackNote');
    expect(statusBarItems[0].show).toHaveBeenCalled();
    expect(registered['rollbacknote.copyRollback']).toBeTypeOf('function');
    expect(registered['rollbacknote.refresh']).toBeTypeOf('function');
    expect(subscriptions.length).toBeGreaterThanOrEqual(2);
  });

  it('copyRollback copies the last-known-good rollback command from the store', async () => {
    await writeFile(storePath, JSON.stringify({
      version: 1,
      snapshots: [{ releaseId: 'r1', version: 'v1.4.2', commit: 'abc', configHash: 'h', timestamp: new Date().toISOString(), healthy: true }],
      rollbacks: {},
    }));
    await activate({ subscriptions: [] });
    await registered['rollbacknote.copyRollback']();
    expect(clipboard.text).toBe('releasectl rollback --to v1.4.2');
    expect(informationMessages[0]).toContain('releasectl rollback --to v1.4.2');
  });

  it('copyRollback falls back gracefully with no snapshots', async () => {
    await activate({ subscriptions: [] });
    await registered['rollbacknote.copyRollback']();
    expect(clipboard.text).toBe('(no rollback command available)');
  });

  it('deactivate is a safe no-op', () => {
    expect(() => deactivate()).not.toThrow();
  });
});
