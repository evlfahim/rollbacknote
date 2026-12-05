export type TestStatus = 'pass' | 'fail' | 'unknown';

export interface ReleaseMetadata {
  /** Number of changed files (or commits) in the release */
  changeSize: number;
  testStatus: TestStatus;
  rollbackAvailable: boolean;
  breakingChange?: boolean;
}

export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

export interface RiskResult {
  score: number; // 0-100
  level: RiskLevel;
  factors: { name: string; points: number; detail: string }[];
}

function changeSizePoints(size: number): { points: number; detail: string } {
  if (size <= 0) return { points: 0, detail: 'no changes' };
  if (size <= 10) return { points: 5, detail: `small change (${size} files)` };
  if (size <= 30) return { points: 15, detail: `moderate change (${size} files)` };
  if (size <= 100) return { points: 25, detail: `large change (${size} files)` };
  return { points: 35, detail: `very large change (${size} files)` };
}

function testPoints(status: TestStatus): { points: number; detail: string } {
  switch (status) {
    case 'pass': return { points: 0, detail: 'tests pass' };
    case 'unknown': return { points: 15, detail: 'test status unknown' };
    case 'fail': return { points: 35, detail: 'tests failing' };
  }
}

export function riskLevel(score: number): RiskLevel {
  if (score < 25) return 'low';
  if (score < 50) return 'medium';
  if (score < 75) return 'high';
  return 'critical';
}

export function scoreRisk(meta: ReleaseMetadata): RiskResult {
  if (!meta || typeof meta.changeSize !== 'number' || Number.isNaN(meta.changeSize)) {
    throw new Error('changeSize must be a number');
  }
  if (!['pass', 'fail', 'unknown'].includes(meta.testStatus)) {
    throw new Error('testStatus must be pass|fail|unknown');
  }
  const factors: RiskResult['factors'] = [];
  const cs = changeSizePoints(Math.max(0, meta.changeSize));
  factors.push({ name: 'changeSize', points: cs.points, detail: cs.detail });
  const tp = testPoints(meta.testStatus);
  factors.push({ name: 'testStatus', points: tp.points, detail: tp.detail });
  const rbPoints = meta.rollbackAvailable ? 0 : 25;
  factors.push({
    name: 'rollbackAvailable',
    points: rbPoints,
    detail: meta.rollbackAvailable ? 'rollback available' : 'rollback unavailable',
  });
  if (meta.breakingChange) {
    factors.push({ name: 'breakingChange', points: 20, detail: 'breaking change' });
  }
  const score = Math.min(100, factors.reduce((sum, f) => sum + f.points, 0));
  return { score, level: riskLevel(score), factors };
}
