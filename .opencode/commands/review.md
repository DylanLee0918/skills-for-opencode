---
description: Review current changes for correctness, regressions, and maintainability
agent: code-reviewer
---

Review the current changes.

$ARGUMENTS

Start with `git status`, `git diff`, and `git diff --staged`. If the diff is empty, review the latest commit.

Read the full files around each change, including imports, call sites, types, tests, and config. Do not review hunks in isolation.

Check:

- Correctness and edge cases.
- Security: auth, object-level authorization, tenancy, input validation, secrets, injection, XSS.
- Data: migrations, constraints, indexes, N+1, transactions.
- Frontend: loading/empty/error states, effects, keys, accessibility, unsafe HTML.
- Backend: validation, ownership, response envelope, error leakage, timeouts.
- Tests: new behavior covered, regression test for bug fixes, no weakened assertions.
- Maintainability: duplication, oversized files/functions, dead code, hidden coupling.

Report only high-confidence findings. Use `[CRITICAL]`, `[HIGH]`, `[MEDIUM]`, `[LOW]` with file, line, impact, and fix. End with the summary table and verdict: APPROVE, WARNING, or BLOCK. Do not edit files.
