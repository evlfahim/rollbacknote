import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const run = promisify(execFile);
const CLI = join(process.cwd(), 'dist', 'cli', 'index.js');

let dir: string;
let store: string;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'rn-cli-'));
  store = join(dir, 'store.json');
});
afterEach(async () => { await rm(dir, { recursive: true, force: true }); });

async function cli(...args: string[]) {
  return run('node', [CLI, ...args, '--store', store]);
}

describe('CLI', () => {
  it('record then rollback prints the rollback command', async () => {
    await cli('record', '--release-id', 'r1', '--version', 'v1.0.0', '--commit', 'abc', '--config-hash', 'h1');
    const { stdout } = await cli('rollback');
    expect(stdout.trim()).toBe('releasectl rollback --to v1.0.0');
  });

  it('check prints risk score and factors', async () => {
    const { stdout } = await cli('check', '--change-size', '5', '--test-status', 'pass');
    expect(stdout).toContain('risk:');
    expect(stdout).toContain('low');
  });

  it('record is idempotent by release id', async () => {
    await cli('record', '--release-id', 'r1', '--version', 'v1.0.0', '--commit', 'abc', '--config-hash', 'h1');
    await cli('record', '--release-id', 'r1', '--version', 'v1.0.1', '--commit', 'def', '--config-hash', 'h2');
    const { stdout } = await cli('rollback');
    expect(stdout.trim()).toBe('releasectl rollback --to v1.0.1');
  });

  it('rollback exits 1 with no healthy snapshot', async () => {
    await expect(cli('rollback')).rejects.toMatchObject({ code: 1 });
  });
});

describe('CLI rollback idempotency', () => {
  it('repeated rollback is idempotent (single rollback action)', async () => {
    await cli('record', '--release-id', 'r1', '--version', 'v1.0.0', '--commit', 'abc', '--config-hash', 'h1');
    await cli('rollback');
    await cli('rollback');
    const { readFile } = await import('node:fs/promises');
    const data = JSON.parse(await readFile(store, 'utf8'));
    expect(Object.keys(data.rollbacks)).toEqual(['r1']);
  });
});
