import type { Snapshot } from './store.js';

export interface RollbackCommand {
  command: string;
  version: string;
  releaseId: string;
  commit: string;
  timestamp: string;
}

/** Pick the most recent healthy snapshot (last known-good state). */
export function lastKnownGood(snapshots: Snapshot[]): Snapshot | undefined {
  const healthy = snapshots.filter(s => s.healthy);
  if (healthy.length === 0) return undefined;
  return [...healthy].sort((a, b) => a.timestamp < b.timestamp ? -1 : a.timestamp > b.timestamp ? 1 : 0).pop();
}

/** Build the one-line rollback command for a snapshot. */
export function rollbackCommand(snapshot: Snapshot): RollbackCommand {
  if (!snapshot || !snapshot.version) throw new Error('snapshot with version is required');
  return {
    command: `releasectl rollback --to ${snapshot.version}`,
    version: snapshot.version,
    releaseId: snapshot.releaseId,
    commit: snapshot.commit,
    timestamp: snapshot.timestamp,
  };
}

/** Build the rollback command from the last known-good snapshot, or undefined if none. */
export function rollbackCommandFor(snapshots: Snapshot[]): RollbackCommand | undefined {
  const snap = lastKnownGood(snapshots);
  return snap ? rollbackCommand(snap) : undefined;
}
