## User problem and scope

Describe the user problem, the proposed scope change, and why it belongs in ccset.
A pull request may be an implementation proposal; submission does not imply
acceptance. Link a relevant issue or design note when one exists.

## Complete user path

For behavior changes, describe the complete user-visible flow and identify
anything intentionally left out. For documentation or tooling changes, describe
the resulting contributor workflow.

## Verification

Record only what actually ran; identify skipped or pending checks and the reason.
For a documentation-only change, links/examples/diff checks may be sufficient.

| Command or manual scenario | Environment | Result |
| --- | --- | --- |
| | | |

For runtime/tooling changes, include `npm run typecheck`, `npm run build`,
relevant `verify:*` fixtures, and full `npm test` evidence. For a bug fix,
describe the regression assertion that fails without the fix.

## Documentation

List any updated English/Chinese documentation (`README.md`, `README.zh-CN.md`,
`CHANGELOG.md`, etc.), or explain why no documentation update is needed.

## TUI evidence

For a significant TUI change, include terminal screenshots. Otherwise write
"Not applicable" and explain why.

## Integration and maintenance impact

For a new Agent or core capability, explain how it reuses core safety semantics,
how its behavior can be repeatedly verified, and its expected startup and
maintenance cost. State whether it should be experimental.
