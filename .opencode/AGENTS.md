# Full-Stack Development Instructions

When the workspace uses a **React 19 + Vite + TypeScript** frontend and a **NestJS + Prisma v6 + PostgreSQL + TypeScript** backend, apply these defaults. The frontend and backend are normally **separate repositories connected by a RESTful API**; do not assume a monorepo.

The repository always wins. Before applying any convention here, inspect the existing code, config, and scripts and match what is already there.

Common reference patterns (use them as examples, not fixed paths):

- **Portfolio-style frontend** — React 19 + Vite + Tailwind v4 + styled-components theme + framer-motion. Static site, 4-space indentation, `@src`/`@components`/`@hooks`/`@assets` aliases, `FunctionComponent` + default exports.
- **Redux/Saga frontend** — React 19 + Vite + MUI 6 + styled-components + Redux Toolkit + redux-saga + axios. `modules/<feature>/{actions,reducers,types}`, `saga/`, `store.ts`, 2-space indentation.
- **NestJS API** — NestJS 11 + Prisma v6 + PostgreSQL, `src/database` PrismaModule, global `api` prefix, global `ValidationPipe`, Jest + Supertest, Prettier `singleQuote` + `trailingComma: all`, 2-space indentation.

Those are examples of shapes, not a required directory layout or a list of repos the agent must access.

## Core Principles

1. **Read before writing.** Inspect the relevant files, imports, call sites, tests, and scripts before proposing or making changes.
2. **Plan multi-file work.** For anything touching more than two or three files, produce a short plan with scope, files, contracts, tests, and risks first.
3. **Test behavior, not implementation.** Add or update tests for every behavior change when the project has a test setup. If it does not, propose one instead of pretending tests ran.
4. **Preserve architecture.** Follow existing module boundaries, naming, state management, data access, and error handling. Do not introduce a second pattern for the same problem.
5. **Small, reviewable diffs.** Do not mix refactoring, formatting, dependency upgrades, and feature work in one change.
6. **Security at the boundary.** Validate all external input, enforce authorization server-side, never trust client data, and never hardcode secrets.
7. **No silent failures.** Handle errors explicitly, log useful server-side context, and show safe user-facing messages.
8. **Verify before claiming done.** Run the relevant lint, test, and build commands for the repo you changed. Report exactly what ran and what passed or failed.

## First: Which Repository Are You In?

Frontend and backend are separate projects. Confirm before running commands:

| Signal | Project |
| --- | --- |
| `index.html`, `vite.config.ts`, `src/main.tsx` | Frontend |
| `nest-cli.json`, `prisma/schema.prisma`, `NestFactory` in `src/main.ts` | Backend |
| `src/modules/`, `src/saga/`, `src/store.ts` | Frontend with Redux + Redux-Saga |
| `src/themes/`, `src/layouts/sections/`, `src/context/` | Portfolio-style frontend |

Run `package.json` scripts from that repo's root. A full-stack change usually touches two repos and needs two verification passes.

## Stack Defaults

### Frontend

- React 19 function components and hooks.
- Vite; TypeScript strict mode.
- **Use the styling system already in the repo:**
  - Portfolio-style: Tailwind v4 + styled-components theme tokens + framer-motion.
  - MUI app: MUI 6 + styled-components.
- **Use the state management already in the repo:**
  - Portfolio-style: local state + context for theme/UI.
  - Small app: Zustand.
  - Big app: Redux Toolkit + Redux-Saga (`modules/`, `saga/`, `store.ts`).
- API base URL from `VITE_API_URL` or the project's existing env name.
- Tests: Vitest + React Testing Library if configured; Playwright for E2E when the project is ready.

### Backend

- NestJS modules, controllers, providers, DTOs, guards, interceptors, and exception filters.
- Prisma v6 with PostgreSQL.
- `class-validator` / `class-transformer` for request DTOs, or the project's existing schema validation.
- Use the repo's test runner. A NestJS backend may use Jest + Supertest; use Vitest only if the repo is already configured for it.
- Migrations are versioned and reviewed. Never edit an applied migration.
- CORS must allow the frontend origin explicitly.

### Quality

- ESLint + Prettier.
- Use the test runner already in the repo: Jest + Supertest in a Jest-configured backend, Vitest + React Testing Library where the frontend adds it, Playwright for E2E when ready.
- CI should run lint, tests, and build; Vite apps typically run `tsc -b` as part of `build`, and NestJS apps use `nest build`.
- **Always use Yarn.** Install with `yarn`, run scripts with `yarn <script>`, add packages with `yarn add` / `yarn add -D`, and keep `yarn.lock` committed. Do not run `npm`, `npx`, `pnpm`, or `bun` in these projects.

If a project uses a different library (Vuex, Pinia, Jotai, Zod, Drizzle, etc.), follow the project and use these defaults only as fallback.

### Delivery and Operations

- Adding or repairing tests? Load `test-setup`; use `e2e-runner`/`/e2e` for Playwright.
- Changing CI, migrations, or release steps? Load `ci-cd`.
- Changing hosting, containers, or release order? Load `deployment`.
- Adding logs, metrics, traces, health checks, or alerts? Load `observability`.
- Adding login, sessions, roles, or tenant access? Load `auth`.
- Adding env vars or a new integration? Load `env-config`.
- Designing a data model, tenancy, retention, or migration? Load `database-design` or use `/db-design`.
- Designing a screen, flow, component, or empty state? Load `ui-design` or use `/ux`.
- Keep auth and tenant checks server-side; never trust the client.
- Keep CI green for the repo you changed.

## Agent Routing

Use subagents proactively when the task matches:

| Task | Agent |
| --- | --- |
| High-level design, scaling, reliability, or cross-cutting architecture | `architect` |
| UI/UX flows, wireframes, component specs, design tokens, UX copy | `ui-ux-designer` |
| New feature, refactor, or migration with unknowns | `planner` |
| React/Vite UI implementation | `frontend-developer` |
| NestJS/Prisma/API implementation | `backend-developer` |
| Code just written or changed | `code-reviewer` |
| New behavior or bug fix that needs tests | `test-engineer` |
| Playwright E2E coverage for a critical journey | `e2e-runner` |
| Build, type, or test failure | `debugger` |
| Auth, input handling, secrets, or sensitive data | `security-reviewer` |
| New data model, tenancy, retention, or database scaling | `database-architect` |
| Prisma schema, migration, index, or slow query review | `database-reviewer` |

Run independent reviews in parallel when possible. Do not ask a subagent to redo work that is already complete.

## Workflow

1. **Identify the repo(s).** Frontend, backend, or both? Read both sides of the contract for a full-stack change.
2. **Explore** — identify the real entry points, data flow, conventions, and commands. Use `rg`/glob rather than guessing.
3. **Design for large changes** — for a new service, scaling work, data-ownership change, or cross-repo architecture, use the `architect` agent or `/design`. For a new data model, tenancy, retention, or database scaling, use `database-architect` or `/db-design`. For a new screen, flow, or component spec, use `ui-ux-designer` or `/ux`. Record significant decisions as ADRs. Otherwise skip to planning.
4. **Plan** — state acceptance criteria, affected files, API/data contracts, test plan, and risks. Ask before expanding scope.
5. **Backend first for contract changes** — update DTOs, endpoint, error shape, and tests; then update the frontend client.
6. **Test** — unit tests for logic, integration tests for API/database boundaries, E2E for critical flows where configured.
7. **Review** — run `code-reviewer` (and `security-reviewer` when relevant). Fix CRITICAL and HIGH findings.
8. **Ship** — run the quality gate for each changed repo, summarize, and use a Conventional Commit message.

## Definition of Done

- [ ] Acceptance criteria are met and demonstrated.
- [ ] Lint passes in each changed repo.
- [ ] Build/typecheck passes in each changed repo.
- [ ] Relevant tests pass; if no test setup exists, that is stated.
- [ ] New behavior has tests when the project supports tests; bug fixes have a regression test.
- [ ] REST contract changes are reflected in both frontend and backend.
- [ ] CORS/auth/error handling verified across the two origins.
- [ ] Significant architecture decisions have an ADR.
- [ ] New data models have an access-pattern/index plan and tenant scoping.
- [ ] UI changes cover loading, empty, error, success, and responsive states.
- [ ] CI still passes when commands, env vars, or migrations changed.
- [ ] No secrets, credentials, or personal data added to source or logs.
- [ ] Authorization is enforced server-side, not only in the UI.
- [ ] No unrelated files or generated artifacts changed.

## Available Commands

| Command | Purpose |
| --- | --- |
| `/design` | Produce a system design document and ADR-ready decisions |
| `/ux` | Design a screen, flow, or component with wireframes, states, and handoff |
| `/plan` | Produce an implementation plan without editing files |
| `/e2e` | Add or repair Playwright E2E coverage |
| `/feature` | Plan and implement a full-stack feature end to end |
| `/review` | Review the current changes for correctness and maintainability |
| `/test` | Add or repair tests and run the relevant suite |
| `/fix` | Diagnose and fix a build, type, or test failure |
| `/db-design` | Design a data model, tenancy strategy, lifecycle, or migration |
| `/db` | Review a Prisma schema, migration, or query |
| `/ship` | Run the pre-merge quality gate and prepare the commit |

## Conventions

### Project Layout

This kit does not assume a monorepo. Frontend and backend have separate:

- `package.json`, `yarn.lock`, and scripts.
- TypeScript/ESLint/Prettier config.
- `.env` / `.env.example`.
- Git history and deployment.

The REST API is the contract. Keep a `docs/api-contract.md` in the backend repo when OpenAPI is not generated, and note the source of truth in the frontend.

### TypeScript

- Match the repo's compiler settings. Typical Vite apps use `strict: true`; some NestJS repos use partial strictness such as `strictNullChecks` with `noImplicitAny: false`. Do not weaken a repo's settings, and ask before tightening them globally.
- Do not add `any`; use `unknown` plus narrowing, generics, or a validated schema.
- Prefer discriminated unions over boolean flag bags.
- Return new objects/arrays rather than mutating inputs.
- Use `type` for unions/aliases and `interface` for extendable object contracts when the project does so.
- Match the file's indentation. Portfolio-style repos often use 4 spaces; Redux/Saga and NestJS repos often use 2. The file wins.

### Frontend

- Match the repository's component style. A portfolio-style repo may use `FunctionComponent<Props>` + default exports; a Redux/Saga repo may mix `FunctionComponent` and hook-based components.
- Use the repo's aliases when present (for example `@src`/`@components`/`@hooks`/`@assets`). Do not mix aliases and long relative paths in the same import group.
- Components are small and composable. Extract hooks for reusable behavior, not for one-off indirection.
- Keep server state and UI state separate. In Redux apps, server data belongs in the store and sagas; in a portfolio-style app, context is for theme/UI only.
- Every data view has loading, empty, error, and success states.
- Use semantic HTML first; add ARIA only when semantics are insufficient.
- Never render untrusted HTML without sanitization.
- Do not use array indexes as keys for reorderable lists.
- Avoid premature memoization; measure before adding `memo`, `useMemo`, or `useCallback`.
- Do not hardcode API URLs; use the env-configured base URL.

### State Management Choice

Choose by project size, not preference alone:

| Signal | Small app → Zustand | Big app → Redux Toolkit + Redux-Saga |
| --- | --- | --- |
| Contributors | 1-3 | Multiple teams or 4+ regular contributors |
| Feature domains | About 1-5 | 6+ or expected to grow there |
| Async work | Simple request/response | Multi-step orchestration, cancellation, retries, waterfalls, background sync |
| State shape | Mostly client/UI plus a few entities | Many normalized entities with cross-domain workflows |
| Debugging | Basic devtools | Strict action log, time-travel, shared conventions |
| Existing code | New small app | Existing Redux/Saga app |

Rules:

- New small project → Zustand.
- Big project, or expected to become big soon → Redux Toolkit + Redux-Saga.
- Existing repo → follow its current choice; do not migrate state libraries unless asked.
- Do not use Redux and Zustand for the same domain.
- Do not add Zustand to a static portfolio-style app.
- Load the `zustand` or `redux-saga` skill for the chosen pattern.

### Zustand

When the repo uses Zustand:

- Use `create<T>()(...)` for typed stores.
- Keep state and actions together in the store.
- Select the smallest value in components; use `useShallow` for object/array selectors.
- Model `isLoading`, `data`, and `error` explicitly for async work.
- Use `devtools` as the outermost middleware and `persist` inside it.
- Persist only selected fields with `partialize`; add `version` + `migrate` when the shape changes.
- Keep derived values out of the store; compute them with selectors.
- Reset stores between tests.
- Do not use Zustand for saga-style multi-step orchestration; choose Redux/Saga for that.
- Load the `zustand` skill for details.

### Redux + Redux-Saga

When the repo uses this pattern:

- Keep the existing `modules/<feature>/{actions,reducers,types}.ts` layout.
- Action constants use `@feature/ACTION` and must be exact. A typo or leading space in a constant silently breaks a watcher.
- Action creators live in `actions.ts`; action unions live in `types.ts`.
- Reducers return new state and handle loading, success, and failure explicitly.
- Sagas use `call`, `put`, `takeLatest`/`takeEvery`, and `try/catch`.
- `rootSaga` composes feature watchers with `all`/`fork`.
- Keep `RootState` and `AppDispatch` typed. Prefer typed `useAppSelector`/`useAppDispatch` for new code; leave existing `connect` components alone unless asked.
- Load the `redux-saga` skill for details.

### Styling

- Portfolio: Tailwind v4 + styled-components theme tokens. Add new tokens to both light and dark theme files. Reuse `src/constants/variants` for motion.
- MUI app: MUI 6 + styled-components. Do not add Tailwind.
- Avoid inline styles except for dynamic values that cannot be classes.
- Keep responsive breakpoints and dark mode consistent with the existing code.

### Backend

- Controllers stay thin; business logic lives in providers/services.
- Validate at the edge with DTOs; do not pass raw request objects into services.
- Use a consistent response envelope if the project already has one; otherwise agree on one before adding endpoints.
- Never expose stack traces, SQL, or internal identifiers to clients.
- Scope every tenant-owned query by the authenticated tenant.
- Use transactions for multi-step writes that must be atomic.
- Add indexes for real query patterns, not speculatively.
- Configure CORS explicitly for the frontend origin; never `*` with credentials.

### Database

- Prisma schema is the source of truth for application data access.
- Migrations are additive and reversible where possible. Destructive changes need a plan and a backup.
- Avoid unbounded `findMany` on user-facing endpoints; paginate.
- Watch for N+1 queries and missing indexes on foreign keys and filter columns.
- Use parameterized queries; never interpolate user input into `$queryRaw`.

### Git

- Conventional Commits: `feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`, `perf:`, `ci:`.
- One logical change per commit. Explain the why in the body when it is not obvious.
- Do not commit `.env`, secrets, coverage output, or build artifacts.
- Do not rewrite pushed history or force-push shared branches without explicit approval.
- When a change spans two repos, link the PRs and merge in contract order (backend compatible first, then frontend).

## Guardrails

Ask before:

- Adding or upgrading a dependency.
- Changing the database schema or an applied migration.
- Changing authentication, authorization, session, or tenancy behavior.
- Changing the REST contract in a breaking way.
- Deleting files, dropping data, or running destructive git commands.
- Editing CI/CD, deployment, or infrastructure configuration.
- Making a cross-cutting refactor outside the requested scope.

Never:

- Commit secrets or real credentials.
- Weaken or delete a failing test to make the suite pass.
- Disable lint/type rules to hide a real problem.
- Log tokens, passwords, full request bodies with PII, or database connection strings.
- Claim a command passed without running it.

## Reporting

When finishing a task, report:

1. Which repo(s) changed and why.
2. Files and contracts affected.
3. Commands run in each repo and their results.
4. Remaining risks, follow-ups, or decisions needed.
