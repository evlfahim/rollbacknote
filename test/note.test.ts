import { describe, it, expect } from 'vitest';
import { renderNote } from '../core/note.js';
import { scoreRisk } from '../core/risk.js';

const base = {
  releaseId: 'rel-1',
  version: 'v1.4.2',
  commit: 'abc123',
  configHash: 'deadbeef',
  timestamp: '2026-12-05T12:00:00.000Z',
  healthy: true,
};

describe('renderNote', () => {
  it('renders evidence, risk and rollback command', () => {
    const risk = scoreRisk({ changeSize: 5, testStatus: 'pass', rollbackAvailable: true });
    const note = renderNote({ ...base, risk, rollbackCommand: 'releasectl rollback --to v1.4.2' });
    expect(note).toContain('# RollbackNote — v1.4.2');
    expect(note).toContain('## Evidence');
    expect(note).toContain('- release: rel-1');
    expect(note).toContain('- commit: abc123');
    expect(note).toContain('- healthy: yes');
    expect(note).toContain('## Risk');
    expect(note).toContain(`- score: ${risk.score}/100 (${risk.level})`);
    expect(note).toContain('## Rollback');
    expect(note).toContain('releasectl rollback --to v1.4.2');
  });

  it('shows no rollback command when absent', () => {
    const risk = scoreRisk({ changeSize: 5, testStatus: 'pass', rollbackAvailable: true });
    const note = renderNote({ ...base, risk });
    expect(note).toContain('(no rollback command available)');
  });

  it('marks unhealthy releases', () => {
    const risk = scoreRisk({ changeSize: 50, testStatus: 'fail', rollbackAvailable: false, breakingChange: true });
    const note = renderNote({ ...base, healthy: false, risk });
    expect(note).toContain('- healthy: no');
    expect(note).toContain('breaking change');
  });

  it('throws on missing required fields', () => {
    expect(() => renderNote({ ...base, version: '', risk: scoreRisk({ changeSize: 1, testStatus: 'pass', rollbackAvailable: true }) })).toThrow();
    expect(() => renderNote({ ...base, risk: undefined as any })).toThrow();
  });
});
