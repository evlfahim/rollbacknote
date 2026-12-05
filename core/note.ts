import type { RiskResult } from './risk.js';

export interface NoteInput {
  releaseId: string;
  version: string;
  commit: string;
  configHash: string;
  timestamp: string;
  healthy: boolean;
  risk: RiskResult;
  rollbackCommand?: string;
}

/** Render the fixed extractive note template: evidence, risk, rollback command. */
export function renderNote(input: NoteInput): string {
  if (!input || !input.releaseId || !input.version || !input.commit || !input.configHash) {
    throw new Error('releaseId, version, commit and configHash are required');
  }
  if (!input.risk || typeof input.risk.score !== 'number') {
    throw new Error('risk result is required');
  }
  const lines: string[] = [];
  lines.push(`# RollbackNote — ${input.version}`);
  lines.push('');
  lines.push('## Evidence');
  lines.push(`- release: ${input.releaseId}`);
  lines.push(`- version: ${input.version}`);
  lines.push(`- commit: ${input.commit}`);
  lines.push(`- config hash: ${input.configHash}`);
  lines.push(`- recorded: ${input.timestamp}`);
  lines.push(`- healthy: ${input.healthy ? 'yes' : 'no'}`);
  lines.push('');
  lines.push('## Risk');
  lines.push(`- score: ${input.risk.score}/100 (${input.risk.level})`);
  for (const f of input.risk.factors) {
    lines.push(`- ${f.name}: ${f.detail} (+${f.points} pts)`);
  }
  lines.push('');
  lines.push('## Rollback');
  lines.push(input.rollbackCommand ? `- ${input.rollbackCommand}` : '- (no rollback command available)');
  return lines.join('\n') + '\n';
}
