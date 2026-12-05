import type { RiskResult } from '../../core/risk.js';

/** Pure status-bar text for a risk result (no vscode imports). */
export function riskIndicatorText(risk: RiskResult): string {
  return `$(warning) RollbackNote: ${risk.level} (${risk.score})`;
}

/** Pure tooltip text for the status bar item. */
export function riskIndicatorTooltip(risk: RiskResult): string {
  const lines = [`Risk: ${risk.level} (${risk.score}/100)`];
  for (const f of risk.factors) lines.push(`- ${f.name}: ${f.detail} (+${f.points})`);
  return lines.join('\n');
}

/** Pure one-click copy payload: the rollback command string. */
export function rollbackCopyText(command: string | undefined): string {
  return command ?? '(no rollback command available)';
}
