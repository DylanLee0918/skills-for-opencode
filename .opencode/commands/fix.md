---
description: Diagnose and fix a build, type, test, or runtime failure
agent: debugger
---

Diagnose and fix:

$ARGUMENTS

Follow the reproduce-isolate-fix-verify loop:

1. Reproduce the failure with the exact command and capture the full output. Use Yarn for every command (`yarn lint`, `yarn build`, `yarn test`); do not run `npm`, `npx`, `pnpm`, or `bun`.
2. Localize the first error. Read the stack trace, the types, and the surrounding code.
3. Form a hypothesis and test one variable at a time.
4. Fix the root cause with the smallest correct diff.
5. Add a regression test that fails without the fix.
6. Run the focused check, the related suite, and lint/typecheck/build when relevant.

Do not suppress errors, loosen types, skip tests, or change unrelated code. If the fix requires a broader refactor, explain why before doing it. If the failure is environment-specific or cannot be reproduced, report the evidence and what is still unknown.

Finish with the root cause, the fix, the regression test, commands run, and results.
