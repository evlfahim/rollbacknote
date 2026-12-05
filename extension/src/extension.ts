import { createJsonStore } from '../../core/store.js';
import { scoreRisk, type ReleaseMetadata } from '../../core/risk.js';
import { rollbackCommandFor } from '../../core/rollback.js';
import { riskIndicatorText, riskIndicatorTooltip, rollbackCopyText } from './riskIndicator.js';

export interface ExtensionContextLike {
  subscriptions: { dispose(): unknown }[];
  globalState?: { get<T>(key: string, defaultValue?: T): T; update(key: string, value: unknown): Thenable<void> };
}

function storePath(): string {
  return process.env.ROLLBACKNOTE_STORE ?? '.rollbacknote.json';
}

function currentMetadata(): ReleaseMetadata {
  const size = Number(process.env.ROLLBACKNOTE_CHANGE_SIZE ?? '0');
  const status = (process.env.ROLLBACKNOTE_TEST_STATUS ?? 'unknown') as ReleaseMetadata['testStatus'];
  return {
    changeSize: Number.isFinite(size) ? size : 0,
    testStatus: ['pass', 'fail', 'unknown'].includes(status) ? status : 'unknown',
    rollbackAvailable: process.env.ROLLBACKNOTE_ROLLBACK_AVAILABLE !== 'false',
    breakingChange: process.env.ROLLBACKNOTE_BREAKING === 'true',
  };
}

export async function activate(context: ExtensionContextLike): Promise<void> {
  const vscode = await import('vscode');
  const statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
  statusBar.command = 'rollbacknote.copyRollback';
  context.subscriptions.push(statusBar);

  const refresh = async () => {
    const store = createJsonStore(storePath());
    const snapshots = await store.list();
    const risk = scoreRisk(currentMetadata());
    const rb = rollbackCommandFor(snapshots);
    statusBar.text = riskIndicatorText(risk);
    statusBar.tooltip = riskIndicatorTooltip(risk);
    statusBar.show();
  };

  context.subscriptions.push(
    vscode.commands.registerCommand('rollbacknote.copyRollback', async () => {
      const store = createJsonStore(storePath());
      const snapshots = await store.list();
      const rb = rollbackCommandFor(snapshots);
      const text = rollbackCopyText(rb?.command);
      await vscode.env.clipboard.writeText(text);
      vscode.window.showInformationMessage(`RollbackNote: copied "${text}"`);
    }),
    vscode.commands.registerCommand('rollbacknote.refresh', refresh),
  );

  await refresh();
}

export function deactivate(): void {}
