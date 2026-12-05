import { describe, it, expect } from 'vitest';
import { lastKnownGood, rollbackCommand, rollbackCommandFor } from '../core/rollback.js';
import type { Snapshot } from '../core/store.js';

const snap = (over: Partial<Snapshot>): Snapshot => ({
  releaseId: 'r1', version: 'v1.0.0', commit: 'abc123', configHash: 'h',
  timestamp: '2026-01-01T00:00:00.000Z', healthy: true, ...over,
});

describe('lastKnownGood', () => {
  it('returns undefined when no snapshots', () => {
    expect(lastKnownGood([])).toBeUndefined();
  });
  it('returns undefined when none healthy', () => {
    expect(lastKnownGood([snap({ healthy: false })])).toBeUndefined();
  });
  it('returns the latest healthy snapshot', () => {
    const a = snap({ releaseId: 'a', timestamp: '2026-01-01T00:00:00Z' });
    const b = snap({ releaseId: 'b', timestamp: '2026-02-01T00:00:00Z' });
    const c = snap({ releaseId: 'c', timestamp: '2026-03-01T00:00:00Z', healthy: false });
    expect(lastKnownGood([a, b, c])?.releaseId).toBe('b');
  });
});

describe('rollbackCommand', () => {
  it('builds releasectl rollback command', () => {
    const cmd = rollbackCommand(snap({ version: 'v1.4.2' }));
    expect(cmd.command).toBe('releasectl rollback --to v1.4.2');
    expect(cmd.version).toBe('v1.4.2');
  });
  it('throws without version', () => {
    expect(() => rollbackCommand(snap({ version: '' }))).toThrow();
  });
});

describe('rollbackCommandFor', () => {
  it('returns undefined with no healthy snapshot', () => {
    expect(rollbackCommandFor([snap({ healthy: false })])).toBeUndefined();
  });
  it('returns command for latest healthy', () => {
    const cmd = rollbackCommandFor([
      snap({ releaseId: 'a', version: 'v1.0.0', timestamp: '2026-01-01T00:00:00Z' }),
      snap({ releaseId: 'b', version: 'v2.0.0', timestamp: '2026-02-01T00:00:00Z' }),
    ]);
    expect(cmd?.command).toBe('releasectl rollback --to v2.0.0');
  });
});
