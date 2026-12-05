# Changelog

## 0.1.0

Initial release.

- Snapshot last known-good release state (version, commit, config hash, timestamp) on every healthy release
- Deterministic risk scoring from release metadata (change size, test status, rollback availability) — no model calls
- One-line rollback command generated from the last known-good snapshot
- Local-first JSON storage, no external service required
- CLI: `rollbacknote record`, `rollbacknote check`, `rollbacknote rollback`
- VS Code extension: status bar risk indicator + one-click copy of the rollback command
- Extractive note rendering (evidence, risk, rollback command) in a fixed template
- Idempotent record/rollback operations keyed by release id
