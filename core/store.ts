import { readFile, writeFile, mkdir, rename } from 'node:fs/promises';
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

export interface RollbackAction {
  releaseId: string;
  command: string;
  timestamp: string; // ISO
}

export interface SnapshotStore {
  record(input: SnapshotInput): Promise<Snapshot>;
  get(releaseId: string): Promise<Snapshot | undefined>;
  list(): Promise<Snapshot[]>;
  recordRollback(releaseId: string, command: string, timestamp?: string): Promise<RollbackAction>;
  getRollback(releaseId: string): Promise<RollbackAction | undefined>;
  listRollbacks(): Promise<RollbackAction[]>;
}

interface StoreFile {
  version: 1;
  snapshots: Snapshot[];
  rollbacks: Record<string, RollbackAction>;
}

export function createJsonStore(filePath: string): SnapshotStore {
  async function load(): Promise<StoreFile> {
    try {
      const raw = await readFile(filePath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<StoreFile>;
      return {
        version: 1,
        snapshots: Array.isArray(parsed.snapshots) ? parsed.snapshots : [],
        rollbacks: parsed.rollbacks && typeof parsed.rollbacks === 'object' ? parsed.rollbacks : {},
      };
    } catch (err: any) {
      if (err && err.code === 'ENOENT') return { version: 1, snapshots: [], rollbacks: {} };
      throw err;
    }
  }

  async function save(data: StoreFile): Promise<void> {
    await mkdir(dirname(filePath), { recursive: true });
    const tmp = join(dirname(filePath), `.${Date.now()}-${Math.random().toString(36).slice(2)}.tmp`);
    await writeFile(tmp, JSON.stringify(data, null, 2) + '\n', 'utf8');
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
    async recordRollback(releaseId, command, timestamp) {
      if (!releaseId || !command) throw new Error('releaseId and command are required');
      const data = await load();
      const action: RollbackAction = {
        releaseId,
        command,
        timestamp: timestamp ?? new Date().toISOString(),
      };
      // Idempotent: re-recording the same release id overwrites, never duplicates.
      data.rollbacks[releaseId] = action;
      await save(data);
      return action;
    },
    async getRollback(releaseId) {
      const data = await load();
      return data.rollbacks[releaseId];
    },
    async listRollbacks() {
      const data = await load();
      return Object.values(data.rollbacks).sort((a, b) => a.timestamp < b.timestamp ? -1 : a.timestamp > b.timestamp ? 1 : 0);
    },
  };
}
