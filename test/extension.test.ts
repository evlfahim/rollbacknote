import { describe, it, expect } from 'vitest';
import { riskIndicatorText, riskIndicatorTooltip, rollbackCopyText } from '../extension/src/riskIndicator.js';
import { scoreRisk } from '../core/risk.js';

describe('extension risk indicator (pure)', () => {
  it('renders text with level and score', () => {
    const r = scoreRisk({ changeSize: 5, testStatus: 'pass', rollbackAvailable: true });
    expect(riskIndicatorText(r)).toContain('low');
    expect(riskIndicatorText(r)).toContain(String(r.score));
  });
  it('tooltip lists factors', () => {
    const r = scoreRisk({ changeSize: 50, testStatus: 'fail', rollbackAvailable: false, breakingChange: true });
    const t = riskIndicatorTooltip(r);
    expect(t).toContain('changeSize');
    expect(t).toContain('testStatus');
    expect(t).toContain('breakingChange');
  });
  it('rollback copy text falls back gracefully', () => {
    expect(rollbackCopyText('releasectl rollback --to v1.0.0')).toBe('releasectl rollback --to v1.0.0');
    expect(rollbackCopyText(undefined)).toBe('(no rollback command available)');
  });
});
