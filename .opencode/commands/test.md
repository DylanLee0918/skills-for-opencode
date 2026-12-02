---
description: Add or repair tests and run the relevant suite
agent: test-engineer
---

Add or repair tests for:

$ARGUMENTS

Work test-first where practical:

1. Inspect the test setup, existing tests, factories, mocks, and package scripts. Use Yarn for every command (`yarn test`, `yarn test:e2e`, `yarn playwright test`); do not run `npm`, `npx`, `pnpm`, or `bun`.
2. State the behavior and the boundary/error cases that matter.
3. Choose the lowest level that can catch the defect: unit, component, integration, or E2E.
4. Write the failing test and confirm it fails for the expected reason.
5. Implement or fix the minimum needed.
6. Run the focused test, then the related suite.
7. Report coverage gaps and any blocked suites.

Use `@testing-vitest-playwright` for patterns. Do not weaken assertions, delete failing tests, or add retries to hide flakiness. Do not change production behavior unless the task requires it; if it does, keep the change minimal.

Finish with the tests added/changed, commands run, results, and remaining gaps.
