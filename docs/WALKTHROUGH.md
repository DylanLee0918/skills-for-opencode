# Walkthrough: How This Kit Works

This guide explains the generated files in plain terms, using three common frontend shapes and one backend shape as examples. Read it once, then use it as a map when you customize the kit. The shapes are patterns, not fixed paths or required repos.

## State Management Decision

| Situation | Use |
| --- | --- |
| Static portfolio, theme/UI flags | Local state + context |
| Small app: 1-3 contributors, about 1-5 domains, simple async work | Zustand |
| Large app: multiple teams, 6+ domains, complex async orchestration | Redux Toolkit + Redux-Saga |
| Existing app | Follow its current choice |

Do not use Redux and Zustand for the same domain. If a new app is expected to become large soon, start with Redux/Saga.

## Package Manager: Yarn

Every project uses Yarn:

```bash
yarn                  # install
yarn add <package>    # dependency
yarn add -D <package> # dev dependency
yarn <script>         # e.g. yarn build, yarn test
yarn <binary>         # e.g. yarn prisma, yarn playwright
```

Do not run `npm`, `npx`, `pnpm`, or `bun`. Commit `yarn.lock` and do not create a `package-lock.json`. For a new project, initialize with Yarn and use Yarn equivalents for scaffolding (`yarn create ...`).

## The Big Picture

You build in two separate places:

```text
Frontend repo (React + Vite)  ── REST/JSON ──▶  Backend repo (NestJS + Prisma)
```

OpenCode runs in one repo at a time. The kit teaches it to:

1. Notice which repo it is in.
2. Design large or cross-cutting changes before writing code.
3. Read the REST contract before changing code.
4. Use the frontend pattern that repo already follows.
5. Run the commands that repo actually has.
6. Update both sides when the contract changes.

## Folder Map

```text
.opencode/
  opencode.json        OpenCode configuration
  AGENTS.md            Always-on rules for every session
  instructions/STACK.md  Detailed frontend/backend conventions
  agents/              Specialists the main agent can launch
  skills/              Reference knowledge loaded only when needed
  commands/            Slash commands such as /design, /db-design, /ux, /plan, /e2e, and /ship
scripts/
  install.mjs          Copies the kit into a project or global config
  validate.mjs         Checks the kit's structure and frontmatter
```

OpenCode discovers these automatically:

- `agents/*.md` become selectable agents.
- `skills/<id>/SKILL.md` become loadable skills.
- `commands/*.md` become slash commands.
- `instructions` in `opencode.json` load `AGENTS.md` and `STACK.md` into every session.

## Agents vs. Skills vs. Commands

| Thing | What it is | When it runs |
| --- | --- | --- |
| Agent | A named assistant with its own prompt, mode, and permissions | When the main agent delegates, or you select it |
| Skill | Reference instructions with a description | When the model decides it is relevant, or you write `@skill-id` |
| Command | A saved prompt template | When you type `/name` |
| Instructions | Always-on project rules | Every session |

A good rule of thumb:

- If it changes *who* is working, it is an **agent**.
- If it is *knowledge* the worker reads, it is a **skill**.
- If it is a *repeatable request* you type, it is a **command**.

## System Design

Use `/design` when the change is architectural: a new service, a scaling problem, data ownership, a new integration, or a cross-repo decision.

- `/design` routes to the read-only `architect` agent.
- The `system-design` skill covers requirements, context, boundaries, data ownership, API/async design, scaling, reliability, observability, security, deployment, and cost.
- The `architecture-decision-records` skill records significant decisions in `docs/adr/`.
- The default is a modular monolith with separate frontend/backend repos, PostgreSQL as the source of truth, Redis only when measured, BullMQ for jobs, and object storage for files.
- The architect is told not to recommend microservices, Kafka, Kubernetes, or a cache without a concrete requirement.

Example request:

```text
/design Add team invitations with email delivery, role selection, and a 10,000-user growth target. Compare a modular monolith with a separate notification service.
```

## Database Architecture

Use `/db-design` when the question is the data model itself: a new domain, tenancy, retention, partitioning, backup/DR, or migration strategy.

- `/db-design` routes to the read-only `database-architect` agent.
- The `database-design` skill covers domain modeling, ERDs, keys, normalization, types, tenancy, access-path indexes, lifecycle, partitioning, backups, privacy, and migrations.
- `database-reviewer` reviews a concrete schema, migration, index, or query; it hands off design work to `database-architect`.
- The default is a shared-schema multi-tenant model with `tenant_id`, access-path-driven indexes, and expand → backfill → switch → contract migrations.
- Partitioning, sharding, RLS, and denormalization require concrete evidence and operational capacity.

Example request:

```text
/db-design Model organizations, users, projects, and tasks. Use a shared schema with tenant_id, design the indexes from the list/board queries, and plan the migration from the current single-tenant tables.
```

## UI/UX Design

Use `/ux` when the screen, flow, component, empty state, or copy is not defined yet.

- `/ux` routes to the read-only `ui-ux-designer` agent.
- The `ui-design` skill covers user flows, information architecture, screen inventory, wireframes, component specs, design tokens, responsive behavior, UX copy, and usability review.
- It reuses the existing design system: portfolio theme tokens, Tailwind, MUI, or styled-components.
- `frontend-developer` implements the spec; `frontend-accessibility` verifies WCAG; `performance-web` checks performance.
- The designer does not write code or invent user research.

Example request:

```text
/ux Design the invite acceptance screen: loading, invalid invite, expired invite, success, and wrong-account states. Include mobile layout, copy, and the component spec.
```

## Testing and Delivery

Use this pack when moving from “it works locally” to “it is tested, observable, and deployable.”

- `/e2e` routes to the `e2e-runner` agent for critical Playwright journeys.
- `test-setup` covers Vitest/RTL/MSW, Jest/Supertest, Playwright config, scripts, coverage, and CI.
- `ci-cd` covers GitHub Actions for both repos, Yarn caching, ephemeral PostgreSQL, migrations, deploy jobs, and rollback.
- `deployment` covers Vercel/Render/Railway/Fly.io, Docker, Prisma release migrations, CORS, health checks, smoke tests, and rollback.
- `observability` covers structured logs, request IDs, metrics, traces, health checks, and alerts.
- `auth` covers sessions vs JWT, refresh rotation, cookies, guards, RBAC, tenancy, and auth tests.
- `env-config` covers Vite/Nest env schemas, fail-fast startup, `.env.example`, and CI/deploy secrets.

Example requests:

```text
/test Add Vitest and React Testing Library to the task feature.
/e2e Cover login and the task creation journey.
Add a GitHub Actions workflow that runs lint, tests, and build with Yarn.
Deploy the API to Render with Prisma migrations and a health check.
Add structured logs and request IDs to the NestJS API.
Add login, refresh rotation, and tenant-scoped authorization.
Validate VITE_API_URL and the backend env at startup.
```

## Portfolio-Style Frontend

A portfolio-style project is a static marketing site.

```text
src/
  components/       Button, Card
  context/          ThemeContext, ThemeProvider
  hooks/            useLocalStorage, useThemeMode, useScrollBar
  layouts/          Navbar, Footer, sections/
  themes/           light/dark token files, types.ts
  constants/        navigation, mock data, framer-motion variants
```

What the kit does here:

- `frontend-developer` follows `FunctionComponent<Props>` + default exports.
- It uses `@src`, `@components`, `@hooks`, `@assets` aliases.
- It uses Tailwind classes from the styled-components theme instead of hardcoded colors.
- It reuses the motion variants in `src/constants/variants`.
- It does not add Redux, API calls, or a router to a static site.

Example request:

```text
Add a "Certifications" section below Skills. Reuse the existing Card and motion variants, add light/dark theme tokens, and lazy-load the section in App.tsx.
```

The agent should read `HeroSection.tsx`, `SkillsSection.tsx`, `themes/types.ts`, the theme files, and `constants/variants/index.ts` before writing.

## Zustand Frontend (Small App)

A small app uses Zustand for shared client state.

```text
src/
  stores/
    useAuthStore.ts
    useTaskStore.ts
    useUiStore.ts
  # or when one store grows:
  stores/
    useBoundStore.ts
    slices/
      authSlice.ts
      taskSlice.ts
```

What the kit does here:

- `frontend-developer` recognizes `src/stores/` and uses Zustand.
- The `zustand` skill covers typed `create<T>()(...)` stores, colocated actions, atomic selectors, `useShallow`, async actions, `persist`/`devtools`, slices, reset, and testing.
- Selectors subscribe to the smallest value; `useShallow` is used for object/array selections.
- Persisted state is limited with `partialize`; shape changes get `version` + `migrate`.
- The agent recommends Redux/Saga instead if the project has complex async orchestration or many domains.

Example request:

```text
Add a task store with tasks, loading, and error. Add addTask, toggleTask, and fetchTasks actions, a typed selector, and a component that uses shallow selection.
```

The agent should touch:

```text
src/stores/useTaskStore.ts
src/features/tasks/...
```

It should not add Redux or a second data-fetching library to the same domain.

## Redux/Saga Frontend (Large App)

A Redux/Saga project is a data app with Redux Toolkit and redux-saga, used when the project is large or has complex async workflows.

```text
src/
  modules/
    reducers.ts        combineReducers + RootState
    pokemon/
      actions.ts       action creators
      reducers.ts      reducer + initial state
      types.ts         Actions constants + state + unions
  saga/
    index.ts           rootSaga
    pokemon.ts         workers + watchers
  store.ts             configureStore + saga middleware
  features/            screens connected to Redux
  pages/               route-level pages
```

What the kit does here:

- `frontend-developer` recognizes the `modules/` + `saga/` + `store.ts` shape.
- The `redux-saga` skill shows the full pattern: actions, reducer, worker, watcher, root saga, typed hooks.
- It keeps `takeLatest` for list/detail requests and explains when `takeEvery` is correct.
- It uses `RootState`/`AppDispatch` and typed `useAppSelector`/`useAppDispatch` for new code.
- It leaves existing `connect` components alone.
- It calls out common traps: a leading space in an action constant, payload/state mismatch, index keys, and `setTimeout` navigation.

Example request:

```text
Add a pokemon search by name. Add the action constants, action creator, reducer state for loading/error/data, a takeLatest watcher, and a search input that dispatches the action.
```

The agent should touch:

```text
src/modules/pokemon/types.ts
src/modules/pokemon/actions.ts
src/modules/pokemon/reducers.ts
src/saga/pokemon.ts
src/features/...
```

It should not add `createSlice` or a second data library. It should keep the existing `immutability-helper` style.

## NestJS Backend

The backend is a separate NestJS 11 repo.

```text
src/
  main.ts              global /api prefix + ValidationPipe
  app.module.ts        ConfigModule + PrismaModule + feature modules
  common/
  config/              app.config.ts, jwt.config.ts via registerAs
  database/            PrismaModule + PrismaService
  modules/
    application/
      application.module.ts
      application.controller.ts
      application.service.ts
prisma/
  schema.prisma
  migrations/
test/
  app.e2e-spec.ts      Jest + Supertest
```

What the kit does here:

- `backend-developer` follows modules/controllers/services/DTOs/guards/filters.
- `database-reviewer` checks Prisma schema, migrations, indexes, and query patterns.
- `STACK.md` requires explicit CORS for the frontend origin, notes the existing `/api` prefix, and keeps the global `ValidationPipe` behavior.
- Tests use Jest + Supertest; the kit does not introduce Vitest into this backend.
- The REST contract is documented in the backend (`docs/api-contract.md` or OpenAPI) and consumed by the frontend through `VITE_API_URL`.

Example request:

```text
Add GET /api/pokemon?search= with pagination. Add query DTO validation, a service method, Prisma query with a case-insensitive filter, and Jest tests.
```

## The Contract Between the Two

When a feature crosses the boundary, work in this order:

1. **Backend** — endpoint, DTOs, status codes, error shape, auth, tests.
2. **Contract** — update OpenAPI or `docs/api-contract.md`.
3. **Frontend** — API call, types, Redux/saga or local state, UI states, tests.
4. **Integration** — run both apps, verify CORS, auth, and the error envelope.

`/feature` encodes this order. `/ship` verifies the repo you are in and reminds you when a full-stack change needs two passes.

## Reading the Agent Frontmatter

```md
---
description: Reviews changed code for correctness
mode: subagent
permissions:
  - action: edit
    resource: "*"
    effect: deny
---

You are a senior code reviewer...
```

- `description` is how the main agent decides to delegate.
- `mode` is `primary`, `subagent`, or `all`.
- `permissions` are ordered rules; the last matching rule wins.
- The body after the second `---` is the system prompt.

Read-only agents deny `edit` and most `shell`, then allow specific inspection commands such as `git diff*`.

## Reading a Skill

```md
---
name: Redux Toolkit + Redux-Saga
description: Module, action, reducer, saga, store, selector, and testing patterns...
---

# Redux Toolkit + Redux-Saga
...
```

- The **directory name** is the skill ID. `.opencode/skills/redux-saga/SKILL.md` is `redux-saga`.
- `description` is what the model sees before loading.
- The body loads only when needed, so skills do not bloat every prompt.

## Reading a Command

```md
---
description: Review the current changes
agent: code-reviewer
---

Review the current changes: $ARGUMENTS
```

- The filename becomes the slash command (`review.md` -> `/review`).
- `agent` selects the specialist.
- `$ARGUMENTS` receives whatever you type after the command.
- If the agent is `mode: subagent`, the command runs in a child session by default.

## How to Extend It

### Add a repeated workflow

1. Create `.opencode/commands/<name>.md`.
2. Set `description`, `agent`, and the prompt body.
3. Use `$ARGUMENTS`.
4. Run `yarn validate`.

### Add project knowledge

1. Create `.opencode/skills/<id>/SKILL.md`.
2. Write a clear `description` so the model knows when to load it.
3. Keep the body focused and practical.
4. Run `yarn validate`.

### Add a specialist

1. Create `.opencode/agents/<id>.md`.
2. Set `description`, `mode`, and permissions.
3. Write the system prompt.
4. Run `yarn validate`.

### Teach it a new stack

Edit `AGENTS.md` and `STACK.md` first. Then update the agent prompts and the skills that mention the old stack. Keep the instructions and skills consistent; contradictory guidance is worse than no guidance.

## Common Mistakes This Kit Guards Against

- Running `yarn build` in the wrong repo.
- Running `npm`/`npx` instead of `yarn`.
- Assuming a monorepo or a shared `packages/` folder.
- Adding Redux or Zustand to the static portfolio.
- Using Zustand for complex multi-step async workflows that need Redux/Saga.
- Mixing Redux and Zustand for the same domain.
- Selecting the whole Zustand store instead of atomic selectors.
- Adding Tailwind to the MUI app.
- Using an array index as a list key.
- Hardcoding the API URL instead of `VITE_API_URL`.
- A typo or leading space in a Redux action constant.
- Sending `response.data` wrapped inconsistently into reducer state.
- Claiming tests passed when the repo has no test script.
- Exposing a server secret through `VITE_*`.
- CORS `*` with credentials.
- Editing an applied Prisma migration.
- Choosing microservices, Kafka, Kubernetes, or a cache before a measured need.
- Adding a queue without idempotency, retries, and a dead-letter path.
- Making a significant architecture decision without an ADR.
- Shipping without health checks, logs, metrics, or alerts.
- Enforcing multi-tenancy only in the UI.
- Running `npm`/`npx` in CI instead of Yarn with `--frozen-lockfile`.
- Using a shared staging database for tests.
- Running `prisma migrate dev` in CI or production.
- Shipping without a health check, smoke test, or rollback plan.
- Putting a server secret in a `VITE_*` variable.
- Storing long-lived tokens in `localStorage`.
- Logging passwords, tokens, cookies, or PII.
- Adding indexes before knowing the queries.
- Partitioning or sharding without volume evidence.
- Enforcing tenancy only in the application layer with no cross-tenant test.
- Denormalizing without a synchronization strategy.
- Implementing a screen before the flow, states, and copy are defined.
- Designing a new visual system when the repo already has one.
- Shipping a data screen without loading, empty, error, and permission states.
- Using placeholder text as a label or color as the only state indicator.

## Verification

After any change to the kit:

```bash
yarn validate
```

After installing into a project:

```bash
yarn install:kit ../my-app --dry-run
yarn install:kit ../my-app
```

Then start OpenCode from the project root and try `/plan`, `/feature`, or `/ship`.
