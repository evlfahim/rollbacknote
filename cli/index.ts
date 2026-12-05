#!/usr/bin/env node
import { createJsonStore } from '../core/store.js';
import { scoreRisk, type TestStatus } from '../core/risk.js';
import { rollbackCommandFor } from '../core/rollback.js';

const USAGE = `rollbacknote - local-first rollback note for releases

Usage:
  rollbacknote record --release-id ID --version V --commit C --config-hash H [--healthy|--unhealthy] [--timestamp ISO]
  rollbacknote check --change-size N --test-status pass|fail|unknown [--rollback-available|--no-rollback] [--breaking]
  rollbacknote rollback

Options:
  --store PATH   Path to the JSON store (default: ./.rollbacknote.json or $ROLLBACKNOTE_STORE)
  --help         Show this help
`;

interface ParsedArgs {
  _: string[];
  flags: Record<string, string | boolean>;
}

function parseArgs(argv: string[]): ParsedArgs {
  const _: string[] = [];
  const flags: Record<string, string | boolean> = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      if (eq >= 0) {
        flags[a.slice(2, eq)] = a.slice(eq + 1);
      } else if (i + 1 < argv.length && !argv[i + 1].startsWith('--')) {
        flags[a.slice(2)] = argv[++i];
      } else {
        flags[a.slice(2)] = true;
      }
    } else {
      _.push(a);
    }
  }
  return { _, flags };
}

function storePath(flags: Record<string, string | boolean>): string {
  const v = flags.store;
  if (typeof v === 'string') return v;
  return process.env.ROLLBACKNOTE_STORE ?? '.rollbacknote.json';
}

function str(flags: Record<string, string | boolean>, key: string): string | undefined {
  const v = flags[key];
  return typeof v === 'string' ? v : undefined;
}

function boolFlag(flags: Record<string, string | boolean>, key: string, dflt: boolean): boolean {
  const v = flags[key];
  if (v === undefined) return dflt;
  if (v === true) return true;
  if (v === 'false' || v === 'no') return false;
  return true;
}

async function cmdRecord(flags: Record<string, string | boolean>): Promise<number> {
  const releaseId = str(flags, 'release-id');
  const version = str(flags, 'version');
  const commit = str(flags, 'commit');
  const configHash = str(flags, 'config-hash');
  const missing = [
    ['release-id', releaseId], ['version', version], ['commit', commit], ['config-hash', configHash],
  ].filter(([, v]) => !v).map(([k]) => `--${k}`);
  if (missing.length) {
    console.error(`record: missing required ${missing.join(', ')}`);
    return 2;
  }
  const store = createJsonStore(storePath(flags));
  const healthy = flags.unhealthy ? false : flags.healthy ? true : true;
  const snap = await store.record({
    releaseId: releaseId!, version: version!, commit: commit!, configHash: configHash!,
    timestamp: str(flags, 'timestamp'), healthy,
  });
  console.log(`recorded ${snap.releaseId} (${snap.version}) healthy=${snap.healthy}`);
  return 0;
}

async function cmdCheck(flags: Record<string, string | boolean>): Promise<number> {
  const changeSizeRaw = str(flags, 'change-size');
  const testStatus = str(flags, 'test-status');
  if (changeSizeRaw === undefined || !testStatus) {
    console.error('check: --change-size and --test-status are required');
    return 2;
  }
  const changeSize = Number(changeSizeRaw);
  if (Number.isNaN(changeSize)) {
    console.error('check: --change-size must be a number');
    return 2;
  }
  if (!['pass', 'fail', 'unknown'].includes(testStatus)) {
    console.error('check: --test-status must be pass|fail|unknown');
    return 2;
  }
  const rollbackAvailable = flags['no-rollback'] ? false : boolFlag(flags, 'rollback-available', true);
  const result = scoreRisk({
    changeSize,
    testStatus: testStatus as TestStatus,
    rollbackAvailable,
    breakingChange: flags.breaking === true || flags.breaking === 'true',
  });
  console.log(`risk: ${result.score}/100 (${result.level})`);
  for (const f of result.factors) console.log(`  - ${f.name}: +${f.points} (${f.detail})`);
  return 0;
}

async function cmdRollback(flags: Record<string, string | boolean>): Promise<number> {
  const store = createJsonStore(storePath(flags));
  const snapshots = await store.list();
  const rb = rollbackCommandFor(snapshots);
  if (!rb) {
    console.error('rollback: no healthy snapshot found; record a healthy release first');
    return 1;
  }
  // Idempotent: recording the same release id overwrites, never duplicates.
  await store.recordRollback(rb.releaseId, rb.command);
  console.log(rb.command);
  return 0;
}

async function main(): Promise<number> {
  const { _, flags } = parseArgs(process.argv.slice(2));
  const cmd = _[0];
  if (flags.help || !cmd) {
    console.log(USAGE);
    return cmd ? 0 : 2;
  }
  switch (cmd) {
    case 'record': return await cmdRecord(flags);
    case 'check': return await cmdCheck(flags);
    case 'rollback': return await cmdRollback(flags);
    default:
      console.error(`unknown command: ${cmd}\n\n${USAGE}`);
      return 2;
  }
}

main().then(code => process.exit(code)).catch(err => {
  console.error(`error: ${err.message}`);
  process.exit(1);
});
