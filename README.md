# RollbackNote

Local-first rollback note for releases: record the last known-good state, score the risk of the current one, and end every note with a single copy-paste rollback command.

## Why it is better than the alternatives

| Tool / approach | External service / API | Risk scoring | Persistent known-good snapshot | Rollback action |
| --- | --- | --- | --- | --- |
| AndersonBlake4023/devtools-release-knowledge-bot | Yes (embedding API + service) | No | Partial | No |
| Vtcqms248016/devtools-dns-cutover | No | No | In-memory only | No |
| Plain changelogs | No | No | No | No |
| **RollbackNote** | **No (local JSON store)** | **Yes (deterministic)** | **Yes (JSON store)** | **Yes (one-line command)** |

## Features

- Snapshot last known-good state (version, commit, config hash, timestamp) on every healthy release
- Deterministic risk score from release metadata (change size, test status, rollback availability) — no model calls
- One-line rollback command generated from the snapshot (e.g. `releasectl rollback --to v1.4.2`)
- Local-first JSON storage, no external service required
- CLI: `rollbacknote record`, `rollbacknote check`, `rollbacknote rollback`
- VS Code extension: status bar risk indicator + one-click copy of the rollback command
- Extractive note rendering: evidence, risk, rollback command in a fixed template
- Idempotent record/rollback operations keyed by release id

## Install and run

```sh
npm install
npm run build
```

CLI:

```sh
# Record a healthy release snapshot (idempotent per release id)
rollbacknote record --release-id rel-123 --version v1.4.2 --commit abc123 \
  --config-hash deadbeef --healthy

# Score the current release (deterministic, no model calls)
rollbacknote check --change-size 42 --test-status pass --rollback-available

# Print the rollback command for the last known-good snapshot
rollbacknote rollback
```

Options: `--store PATH` (default `./.rollbacknote.json` or `$ROLLBACKNOTE_STORE`), `--help`.
Exit codes: `0` success, `1` usage/runtime error.

VS Code extension: open the repo in VS Code and press F5 (or install the `extension/` folder). It shows a status bar item with the current release risk and provides `RollbackNote: Copy Rollback Command` and `RollbackNote: Refresh Risk Indicator`.

## Tests

```sh
npm test          # vitest
npm run typecheck # tsc --noEmit
npm run build     # tsc -> dist/
```

## Turning the core into a plugin

The core is deliberately framework-free: `core/` has no VS Code or CLI imports and is exported from `core/index.ts`. To reuse it in any Node tool:

```ts
import { recordSnapshot, scoreRisk, rollbackCommand, renderNote } from 'rollbacknote';

recordSnapshot(storePath, { releaseId, version, commit, configHash, healthy, timestamp });
const risk = scoreRisk({ changeSize, testStatus, rollbackAvailable, breaking });
const cmd = rollbackCommand(storePath);
const note = renderNote({ snapshot, risk });
```

- Import the built package (`dist/core/index.js`, exposed via `main`) or the source directly with your bundler.
- Pass an explicit store path (or set `ROLLBACKNOTE_STORE`) so the plugin never writes outside the project.
- Because record/rollback are idempotent per release id, plugins can safely re-run on every release without duplicating state.
- The extension and CLI are both thin shells over this same core, so any new host (CI bot, release dashboard, another editor) can reuse it unchanged.

## Project layout

```
core/        Framework-free core library (store, risk, rollback, note)
cli/         CLI entry point (thin shell over core)
extension/   VS Code extension shell (thin UI over core)
test/        vitest tests
```
