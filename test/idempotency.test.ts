import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createJsonStore } from '../core/store.js';

let dir: string;
let file: string;
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'rn-idem-'));
  file = join(dir, 'store.json');
});
afterEach(async () => { await rm(dir, { recursive: true, force: true }); });

describe('idempotent record/rollback keyed by release id', () => {
  it('record overwrites same releaseId without duplicating', async () => {
    const store = createJsonStore(file);
    await store.record({ releaseId: 'r1', version: 'v1.0.0', commit: 'a', configHash: 'h', timestamp: '2026-01-01T00:00:00Z' });
    await store.record({ releaseId: 'r1', version: 'v1.0.1', commit: 'b', configHash: 'h', timestamp: '2026-01-02T00:00:00Z' });
    const list = await store.list();
    expect(list.length).toBe(1);
    expect(list[0].version).toBe('v1.0.1');
  });

  it('recordRollback overwrites same releaseId without duplicating', async () => {
    const store = createJsonStore(file);
    await store.recordRollback('r1', 'releasectl rollback --to v1.0.0', '2026-01-01T00:00:00Z');
    await store.recordRollback('r1', 'releasectl rollback --to v1.0.1', '2026-01-02T00:00:00Z');
    const list = await store.listRollbacks();
    expect(list.length).toBe(1);
    expect(list[0].command).toBe('releasectl rollback --to v1.0.1');
    expect(list[0].timestamp).toBe('2026-01-02T00:00:00Z');
  });

  it('recordRollback keeps distinct release ids separate', async () => {
    const store = createJsonStore(file);
    await store.recordRollback('r1', 'cmd-1');
    await store.recordRollback('r2', 'cmd-2');
    expect((await store.listRollbacks()).length).toBe(2);
  });

  it('getRollback returns undefined for unknown id', async () => {
    const store = createJsonStore(file);
    expect(await store.getRollback('nope')).toBeUndefined();
  });

  it('recordRollback requires releaseId and command', async () => {
    const store = createJsonStore(file);
    await expect(store.recordRollback('', 'cmd')).rejects.toThrow();
    await expect(store.recordRollback('r1', '')).rejects.toThrow();
  });
});
