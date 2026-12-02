---
description: Plan and implement a full-stack feature across separate frontend and backend repos
agent: build
---

Implement the following feature end to end:

$ARGUMENTS

This workspace treats the frontend and backend as **separate repositories connected by REST**. First determine which repo you are in and where the other one lives. If you cannot find the backend or frontend repo, ask before inventing a contract.

Follow this workflow:

1. **Identify the repos.** Frontend (`index.html`, `vite.config.ts`), backend (`nest-cli.json`, `prisma/schema.prisma`), or both. Use Yarn in each repo; do not run npm/npx/pnpm/bun.
2. **Read the contract first.** Inspect the backend DTOs/controller and the frontend API layer/types. Decide the endpoint, request/response shapes, status codes, auth, and errors.
3. **Design first for large changes.** If this introduces a new service, changes data ownership, needs scaling/reliability work, or spans both repos architecturally, use the `architect` agent or `/design`. Record significant decisions as ADRs.
4. **Plan** if the change touches more than two or three files or has unknowns. Use the `planner` subagent and wait for the plan.
5. **Backend first** with `backend-developer`: DTOs, validation, authorization, service/Prisma logic, errors, CORS if the origin changes, and tests.
6. **Frontend next** with `frontend-developer`:
   - Portfolio-style: theme tokens, aliases, `FunctionComponent`, lazy sections.
   - Small app: Zustand stores (`src/stores/`) with typed actions, selectors, `useShallow`, and explicit loading/error state.
   - Big app: Redux/Saga (`modules/<feature>`, actions/reducers/sagas, typed hooks, axios client).
   - Do not mix Zustand and Redux for the same domain. Follow the existing repo choice.
7. **Test** with `test-engineer` where the repo has a test setup. Use Vitest/RTL for a configured frontend and Jest/Supertest for a Jest-configured backend. If a repo has no setup, say so and propose it instead of pretending.
8. **Review** with `code-reviewer` and, for auth/input/secrets/tenancy, `security-reviewer`. Fix CRITICAL and HIGH findings.
9. **Verify both repos.** Run the scripts that exist in each `package.json`; for Vite apps, `yarn build` is the typecheck + build gate.

Use `@system-design` and `@architecture-decision-records` for the design step, `@typescript-standards`, `@api-contract`, `@zustand` (small app), `@redux-saga` (big app), and `@project-quality-gate`.

Keep the change reviewable. Do not add dependencies, change the schema, alter auth behavior, or make a breaking contract change without asking. Finish with the changed repos, files, contracts, tests, commands run, and remaining risks.
