---
description: Run the pre-merge quality gate for the current repo and prepare a Conventional Commit
agent: build
---

Prepare the current change for merge:

$ARGUMENTS

Load `@project-quality-gate` and run the gates that exist in this repository.

1. Identify the repo: frontend, backend, or both. Do not run a frontend command in the backend repo.
2. Inspect each changed repo's `package.json` scripts before running anything. Use Yarn for every command; do not run `npm`, `npx`, `pnpm`, or `bun`.
3. Review the diff: only intended files; no secrets, `.env`, coverage, build output, or debug logs.
4. Run lint.
5. Run typecheck if the script exists; otherwise note that `tsc -b` runs inside the Vite `build`.
6. Run the relevant tests if a test script exists. Use the repo's runner (Jest + Supertest in a Jest-configured backend); if the frontend has no test script, state that explicitly.
7. Run the production build.
8. For backend changes: run `yarn prisma validate` and `yarn prisma migrate status` when the schema or migrations changed.
9. For full-stack changes: verify the REST contract, CORS, auth headers, and error shape against both repos.
10. Perform a security pass on the diff: auth, tenancy, validation, secrets, injection, error leakage.
11. Suggest a Conventional Commit message and a PR summary with a test plan. If two repos changed, propose one commit/PR per repo and note the merge order (backend-compatible first).

Do not claim a gate passed without running it. If a gate is missing or blocked, say so explicitly. Finish with the gate table, the proposed commit message, and any remaining risks.
