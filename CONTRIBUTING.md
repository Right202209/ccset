# Contributing to ccset

Bug fixes, docs, tests, and complete product proposals are welcome. A PR may be the proposal and implementation; a preceding issue is optional. Submission does not oblige acceptance: the maintainer decides scope, merge, and npm release unless explicitly delegated.

## Working on a change

Follow [AGENTS.md](AGENTS.md) for architecture boundaries, coding constraints, and verification commands.

## Pull requests

Use [the template](.github/PULL_REQUEST_TEMPLATE.md). Explain the user problem, resulting complete path, scope/maintenance cost, actual checks and pending evidence. Update both `README.md` and `README.zh-CN.md` when user-facing behavior changes. Significant TUI changes need terminal screenshots; behavior changes need repeatable manual scenarios.

Unresolved data-loss, credential-exposure, or broken-contract findings stop merging. Draft proposals are welcome; only complete verified changes can merge.

## New agents

An integration must serve a concrete user scenario, have repeatable format/behavior checks, reuse core safety, and preserve startup/interaction quality. Do not bundle the target Agent or execute it for detection/configuration. Explicit session launch is a separate capability.

Ship the module under `src/agents/<id>/`, static registration in `src/registry.ts`, verification fixtures under `scripts/`, bilingual messages, and executable manual scenarios. State any shared-core extension and its regression scope. Limited continuing evidence may justify an experimental label; merging creates neither permanent support nor a lifetime maintenance obligation for the contributor.

Provider-specific runtime branches require a general capability or strong evidence of broader need. Presets in `presets/` are offline public data with no credentials, shell commands, or paid placement.

## Verification

Run `npm run typecheck`, `npm run build`, and the relevant `verify:*` scripts sequentially (they share `.verify/`). Runtime/tooling changes need full `npm test` evidence locally or in CI before merge. Regressions must fail without the fix. Platform-specific changes need evidence on that platform.

## License

Contributions use the project's MIT License; confirm you have the right to submit them. No CLA or DCO sign-off is required.
