import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';

export interface Snapshot {
  releaseId: string;
  version: string;
  commit: string;
  configHash: string;
  timestamp: string; // ISO
  healthy: boolean;
}

export interface SnapshotInput {
  releaseId: string;
  version: string;
  commit: string;
  configHash: string;
  timestamp?: string;
  healthy?: boolean;
}

export interface SnapshotStore {
  record(input: SnapshotInput): Promise<Snapshot>;
  get(releaseId: string): Promise<Snapshot | undefined>;
  list(): Promise<Snapshot[]>;
}

interface StoreFile {
  version: 1;
  snapshots: Snapshot[];
}

export function createJsonStore(filePath: string): SnapshotStore {
  async function load(): Promise<StoreFile> {
    try {
      const raw = await readFile(filePath, 'utf8');
      const parsed = JSON.parse(raw) as StoreFile;
      if (!parsed || !Array.isArray(parsed.snapshots)) return { version: 1, snapshots: [] };
      return { version: 1, snapshots: parsed.snapshots };
    } catch (err: any) {
      if (err && err.code === 'ENOENT') return { version: 1, snapshots: [] };
      throw err;
    }
  }

  async function save(data: StoreFile): Promise<void> {
    await mkdir(dirname(filePath), { recursive: true });
    const tmp = join(dirname(filePath), `.${Date.now()}-${Math.random().toString(36).slice(2)}.tmp`);
    await writeFile(tmp, JSON.stringify(data, null, 2) + '\n', 'utf8');
    const { rename } = await import('node:fs/promises');
    await rename(tmp, filePath);
  }

  return {
    async record(input) {
      if (!input.releaseId || !input.version || !input.commit || !input.configHash) {
        throw new Error('releaseId, version, commit and configHash are required');
      }
      const data = await load();
      const snapshot: Snapshot = {
        releaseId: input.releaseId,
        version: input.version,
        commit: input.commit,
        configHash: input.configHash,
        timestamp: input.timestamp ?? new Date().toISOString(),
        healthy: input.healthy ?? true,
      };
      const idx = data.snapshots.findIndex(s => s.releaseId === snapshot.releaseId);
      if (idx >= 0) data.snapshots[idx] = snapshot;
      else data.snapshots.push(snapshot);
      await save(data);
      return snapshot;
    },
    async get(releaseId) {
      const data = await load();
      return data.snapshots.find(s => s.releaseId === releaseId);
    },
    async list() {
      const data = await load();
      return [...data.snapshots].sort((a, b) => a.timestamp < b.timestamp ? -1 : a.timestamp > b.timestamp ? 1 : 0);
    },
  };
}
