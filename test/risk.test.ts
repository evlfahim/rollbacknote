import { describe, it, expect } from 'vitest';
import { scoreRisk, riskLevel } from '../core/risk.js';

describe('scoreRisk', () => {
  it('scores a clean small release as low risk', () => {
    const r = scoreRisk({ changeSize: 3, testStatus: 'pass', rollbackAvailable: true });
    expect(r.score).toBe(5);
    expect(r.level).toBe('low');
  });

  it('scores failing tests heavily', () => {
    const r = scoreRisk({ changeSize: 5, testStatus: 'fail', rollbackAvailable: true });
    expect(r.score).toBe(40);
    expect(r.level).toBe('medium');
  });

  it('adds points for unknown test status and missing rollback', () => {
    const r = scoreRisk({ changeSize: 20, testStatus: 'unknown', rollbackAvailable: false });
    expect(r.score).toBe(15 + 15 + 25);
    expect(r.level).toBe('high');
  });

  it('adds breaking change points and caps at 100', () => {
    const r = scoreRisk({ changeSize: 500, testStatus: 'fail', rollbackAvailable: false, breakingChange: true });
    expect(r.score).toBe(100);
    expect(r.level).toBe('critical');
  });

  it('is deterministic', () => {
    const meta = { changeSize: 42, testStatus: 'unknown' as const, rollbackAvailable: false, breakingChange: true };
    expect(scoreRisk(meta)).toEqual(scoreRisk(meta));
  });

  it('throws on invalid input', () => {
    expect(() => scoreRisk({ changeSize: NaN, testStatus: 'pass', rollbackAvailable: true })).toThrow();
    expect(() => scoreRisk({ changeSize: 1, testStatus: 'bogus' as any, rollbackAvailable: true })).toThrow();
  });
});

describe('riskLevel', () => {
  it('maps score ranges', () => {
    expect(riskLevel(0)).toBe('low');
    expect(riskLevel(24)).toBe('low');
    expect(riskLevel(25)).toBe('medium');
    expect(riskLevel(50)).toBe('high');
    expect(riskLevel(75)).toBe('critical');
  });
});
