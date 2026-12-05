# RollbackNote

> RollbackNote is a local-first CLI and VS Code extension that records the last known-good release state, scores the risk of the current one, and ends every note with a single copy-paste rollback command.

Task: RollbackNote: local-first rollback note for releases capturing last known-good state, risk and rollback command; better than changelogs by ending in one rollback action #devtools #vscode #web _(idea from Jarvis)_

## Why it is better than what exists
- AndersonBlake4023/devtools-release-knowledge-bot (decision-first but requires an external embedding API and a separate service)
- Vtcqms248016/devtools-dns-cutover (DNS-only, in-memory state, no risk scoring or persistent notes)
- plain changelogs (no rollback action, no risk signal, no known-good snapshot)

## Features
- Snapshot last known-good state (version, commit, config hash, timestamp) on every healthy release
- Deterministic risk score from release metadata (change size, test status, rollback availability) with no model calls
- One-line rollback command generated from the snapshot (e.g. `releasectl rollback --to v1.4.2`)
- Local-first storage in a JSON/SQLite file, no external service required
- CLI: `rollbacknote record`, `rollbacknote check`, `rollbacknote rollback`
- VS Code extension: status bar shows current release risk, one click copies the rollback command
- Extractive note rendering: evidence, risk, rollback command in a fixed template
- Idempotent record/rollback operations keyed by release id

## Stack
TypeScript/Node (CLI + VS Code extension), local JSON/SQLite storage, vitest for tests

## Becoming a plugin
VS Code extension wrapping the same core library: core logic (snapshot, risk scoring, rollback command) lives in a framework-free `core/` module with no VS Code imports, so the extension is a thin UI shell; the CLI and extension share it, and the core can be reused in any Node tool.

## Steps
- [x] 1. Scaffold npm project with TypeScript, vitest, and a core/ module; run `npm test` to confirm the runner works
- [x] 2. Implement the snapshot store (JSON file) with record/get/list operations and tests
- [x] 3. Implement deterministic risk scoring from release metadata and tests
- [x] 4. Implement rollback command generation from the last known-good snapshot and tests
- [x] 5. Implement the CLI (record, check, rollback) and run it against a sample release
- [x] 6. Add idempotent record/rollback keyed by release id and test re-runs
- [x] 7. Render the fixed note template (evidence, risk, rollback command) and test output
- [ ] 8. Build the VS Code extension shell: status bar risk indicator and one-click copy rollback command
- [ ] 9. Add extension activation wiring and a smoke test for the core-to-extension boundary
- [ ] 10. Write the README with run instructions and how to turn the core into a plugin
