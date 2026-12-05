import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createJsonStore } from '../core/store.js';

let dir: string;
let file: string;
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'rollbacknote-'));
  file = join(dir, 'snapshots.json');
});
afterEach(async () => { await rm(dir, { recursive: true, force: true }); });

describe('json snapshot store', () => {
  it('records and gets a snapshot', async () => {
    const store = createJsonStore(file);
    const s = await store.record({ releaseId: 'r1', version: 'v1.0.0', commit: 'abc', configHash: 'h1', timestamp: '2026-01-01T00:00:00.000Z' });
    expect(s.healthy).toBe(true);
    const got = await store.get('r1');
    expect(got?.version).toBe('v1.0.0');
  });

  it('is idempotent per releaseId (overwrites)', async () => {
    const store = createJsonStore(file);
    await store.record({ releaseId: 'r1', version: 'v1.0.0', commit: 'abc', configHash: 'h1' });
    await store.record({ releaseId: 'r1', version: 'v1.0.1', commit: 'def', configHash: 'h2' });
    expect((await store.list()).length).toBe(1);
    expect((await store.get('r1'))?.version).toBe('v1.0.1');
  });

  it('lists snapshots sorted by timestamp', async () => {
    const store = createJsonStore(file);
    await store.record({ releaseId: 'b', version: 'v2', commit: 'c', configHash: 'h', timestamp: '2026-02-01T00:00:00.000Z' });
    await store.record({ releaseId: 'a', version: 'v1', commit: 'c', configHash: 'h', timestamp: '2026-01-01T00:00:00.000Z' });
    const list = await store.list();
    expect(list.map(s => s.releaseId)).toEqual(['a', 'b']);
  });

  it('returns undefined for unknown id and empty list initially', async () => {
    const store = createJsonStore(file);
    expect(await store.get('nope')).toBeUndefined();
    expect(await store.list()).toEqual([]);
  });

  it('rejects missing required fields', async () => {
    const store = createJsonStore(file);
    await expect(store.record({ releaseId: '', version: 'v', commit: 'c', configHash: 'h' })).rejects.toThrow();
  });
});
