# Skills for OpenCode

A curated OpenCode V2 setup for a **React 19 + Vite + TypeScript** frontend and a **NestJS + Prisma v6 + PostgreSQL** backend, where the two run as **separate projects connected by a RESTful API**. It covers both application implementation and high-level system design.

It gives you 12 focused agents, 23 skills, 11 slash commands, shared project instructions, and a zero-dependency installer and validator. The mechanics follow the `.opencode` conventions used by [SkillsForOpenCode](https://github.com/tusharkrbarman/SkillsForOpenCode), rebuilt for OpenCode V2's native `agents`, `skills`, and `commands` layout.

**Adding this to an existing project?** Jump to the [Quick Install Guide](#quick-install-guide).

## Why This Kit

- **Small by design.** Twelve agents cover the workflow instead of forty-eight. Skills load only when relevant, keeping context lean.
- **Two-repo aware.** Frontend and backend are separate repos. The kit checks which repo you are in, updates the REST contract on both sides, and runs the right commands for each.
- **Matches your frontend patterns.** It understands the portfolio-style shape (Tailwind + styled-components theme + framer-motion), the small-app Zustand shape, and the large-app Redux/Saga shape (MUI + Redux Toolkit + redux-saga).
- **Stack-specific.** React 19, Vite, Tailwind, MUI, NestJS, Prisma v6, and PostgreSQL instead of generic advice.
- **System design included.** An `architect` agent, `/design` command, `system-design` skill, and ADR workflow cover boundaries, scaling, reliability, observability, deployment, and cost.
- **Database architecture included.** A `database-architect` agent and `database-design` skill cover domain modeling, keys, tenancy, lifecycle, partitioning, backups, and migration strategy.
- **UI/UX included.** A `ui-ux-designer` agent and `ui-design` skill cover flows, wireframes, component specs, design tokens, UX copy, responsive behavior, and usability review.
- **Delivery included.** Test setup, Playwright E2E, CI/CD, deployment, auth, observability, and env validation are first-class skills, not afterthoughts.
- **Enforced workflow.** Design, plan, implement, test, review, and ship are explicit steps with commands.
- **Portable.** Drop `.opencode` into any project, or install globally.
- **Validated.** `yarn validate` checks config, agent permissions, skill IDs, and command-to-agent references.

## Pattern Sources

The defaults are derived from three common shapes. They are examples, not hard-coded paths:

| Pattern | Shape | Key conventions |
| --- | --- | --- |
| Portfolio-style frontend | Marketing / static site | React 19, Vite, Tailwind v4, styled-components theme, framer-motion, `@src`/`@components`/`@hooks`/`@assets` aliases, `FunctionComponent` + default exports, 4-space indentation |
| Zustand frontend | Small application | React 19, Vite, Zustand 5, domain stores or slices, `create<T>()(...)`, selectors, `useShallow`, `persist`/`devtools` |
| Redux/Saga frontend | Large application | React 19, Vite, MUI 6, styled-components, Redux Toolkit, redux-saga, axios, `modules/<feature>`, `saga/`, `store.ts`, 2-space indentation |
| NestJS API | Backend | NestJS 11, Prisma v6, PostgreSQL, `src/database` PrismaModule, global `/api` prefix, global ValidationPipe, Jest + Supertest, Prettier `singleQuote` |

The kit does not assume a monorepo. Each repo has its own `package.json`, `yarn.lock`, env files, scripts, and Git history. The REST API is the contract between them.

For a plain-language explanation of every file and how a feature flows through both repos, read [docs/WALKTHROUGH.md](docs/WALKTHROUGH.md).

## State Management Decision

| Situation | Use |
| --- | --- |
| Static portfolio, theme/UI flags | Local state + context |
| Small app: 1-3 contributors, about 1-5 domains, simple async work | Zustand |
| Large app: multiple teams, 6+ domains, complex async orchestration | Redux Toolkit + Redux-Saga |
| Existing app | Follow its current choice; do not migrate unless asked |

These are heuristics, not hard rules. The repository and team constraints win.

Do not use Redux and Zustand for the same domain. If a new app is expected to become large soon, start with Redux/Saga instead of planning a later rewrite.

A minimal Zustand store:

```ts
import { create } from "zustand";

type CounterState = {
  count: number;
  increment: () => void;
};

export const useCounterStore = create<CounterState>()((set) => ({
  count: 0,
  increment: () => set((state) => ({ count: state.count + 1 })),
}));
```

Read `.opencode/skills/zustand/SKILL.md` for the full implementation guide: selectors, `useShallow`, async actions, `persist`, `devtools`, slices, reset, and testing.

## Requirements

- OpenCode **V2** (`opencode --version` should report `v2.x`).
- Node.js 20+ for the installer and validator.
- **Yarn** for every project (`yarn.lock` is the committed lockfile).
- A frontend/backend project using the stack above, or one willing to adapt these conventions.

## Quick Install Guide

Use this when adding the kit to an existing frontend or backend repository. Run it once per repo.

### 1. Get the kit

```bash
git clone https://github.com/DylanLee0918/skills-for-opencode.git
cd skills-for-opencode
yarn
yarn validate
```

If you already have the repo, run `git pull` and `yarn validate`.

### 2. Preview the install

```bash
yarn install:kit ../my-app --dry-run
```

`../my-app` is the target project root. An absolute path works too:

```bash
yarn install:kit "E:\Projects\my-app" --dry-run
```

### 3. Install into the project

```bash
yarn install:kit ../my-app
```

The installer copies `.opencode/` into `../my-app/.opencode/` and never deletes existing files. Existing files are skipped by default.

Useful flags:

```bash
yarn install:kit ../my-app --dry-run   # preview only
yarn install:kit ../my-app --force     # overwrite existing files, keeping *.bak copies
```

### 4. Install into the second repo

Because the frontend and backend are separate repos, install once in each:

```bash
yarn install:kit ../frontend
yarn install:kit ../backend
```

The same `.opencode` works in both; the agents detect whether they are in the frontend or backend repo.

### 5. Start OpenCode from the project root

```bash
cd ../frontend
opencode
```

Run the backend session separately:

```bash
cd ../backend
opencode
```

Start OpenCode at the project root so `.opencode/AGENTS.md` and `.opencode/instructions/STACK.md` resolve correctly.

### 6. Verify the install

```bash
cd ../frontend
opencode debug agents
```

You should see the custom agents, including `architect`, `ui-ux-designer`, `planner`, `frontend-developer`, `backend-developer`, `code-reviewer`, `test-engineer`, `e2e-runner`, `security-reviewer`, `database-architect`, `database-reviewer`, and `debugger`.

In the TUI, try:

```text
/design Add team invitations with email delivery and role selection
/plan Add a task filter bar
/e2e Cover the invitation acceptance flow
/ship
```

Installed layout:

```text
my-app/
  .opencode/
    opencode.json
    AGENTS.md
    instructions/STACK.md
    agents/
    skills/
    commands/
  package.json
  yarn.lock
  src/
```

### 7. If the project already has config

The installer protects both project-level and root-level config:

- If `.opencode/opencode.json` exists, it is skipped and the installer prints the fields to merge.
- If a root `opencode.json` or `opencode.jsonc` exists, the installer warns that a discovered `.opencode` config overrides it for conflicting fields.

Merge these fields instead of maintaining two competing configs:

```jsonc
{
  "instructions": [
    ".opencode/AGENTS.md",
    ".opencode/instructions/STACK.md"
  ],
  "permissions": [
    /* keep your existing rules, optionally add the kit's guardrails */
  ]
}
```

Start OpenCode from the project root so those relative paths resolve.

### 8. Update later

After pulling a newer kit:

```bash
cd skills-for-opencode
git pull
yarn validate
yarn install:kit ../frontend --dry-run
yarn install:kit ../frontend --force
```

Review the `.bak` files and the diff before committing the updated `.opencode/`.

### 9. Install globally instead

To make the agents and skills available in every project:

```bash
yarn install:kit --global
```

This copies them into `~/.config/opencode/` and creates a global `opencode.json` with the kit's permissions if one does not exist. If a global config exists, the installer prints the permission block to merge.

> **Windows:** the global config directory is `%USERPROFILE%\.config\opencode`, which is what `opencode debug paths` reports as `config`.

## Using the Kit

### Use it in this repository

```bash
yarn
yarn validate
opencode
```

Then try:

```text
/design Add team invitations with email delivery and role selection
/db-design Model invitations, roles, and tenant boundaries
/ux Design the invite acceptance screen and its states
/plan Add team invitations with email delivery and role selection
/feature Add a task filter bar to the project board
/e2e Cover the invitation acceptance flow
/review
/ship
```

## What's Inside

```text
.opencode/
  opencode.json          V2 config: instructions + permissions
  AGENTS.md              Core workflow, repo detection, conventions, guardrails
  instructions/
    STACK.md             Two-repo model, portfolio/Zustand/Redux patterns, backend contract
  agents/                12 Markdown agents
  skills/                23 SKILL.md skills
  commands/              11 slash commands
scripts/
  install.mjs            Portable installer
  validate.mjs           Zero-dependency validator
docs/
  WALKTHROUGH.md         Plain-language guide to how the kit works
```

### Agents

| Agent | Mode | Use it for |
| --- | --- | --- |
| `architect` | subagent, read-only | System design, boundaries, scaling, reliability, observability, ADR-ready decisions |
| `ui-ux-designer` | subagent, read-only | Flows, wireframes, component specs, design tokens, UX copy, usability review |
| `planner` | subagent, read-only | Feature plans, refactors, migrations, risk discovery |
| `frontend-developer` | all | React 19/Vite implementation for portfolio, Zustand, and Redux/Saga apps |
| `backend-developer` | all | NestJS/Prisma/PostgreSQL implementation |
| `code-reviewer` | subagent, read-only | Diff review for correctness, regressions, tests, maintainability |
| `test-engineer` | all | Vitest/RTL on the frontend, Jest/Supertest on a Jest-configured backend, Playwright E2E |
| `e2e-runner` | subagent | Playwright coverage for critical user journeys, auth fixtures, and flakiness |
| `debugger` | all | Build, type, test, and runtime failures |
| `security-reviewer` | subagent, read-only | Auth, authorization, tenancy, input, secrets, OWASP |
| `database-architect` | subagent, read-only | Domain modeling, keys, tenancy, lifecycle, partitioning, backups, migration design |
| `database-reviewer` | subagent, read-only | Prisma schema, migrations, indexes, query performance review |

Read-only agents deny edits and restrict shell to inspection commands. `database-reviewer` may also run `prisma validate` and `migrate status`.

### Skills

| Skill | Covers |
| --- | --- |
| `frontend-react-vite` | Portfolio, Zustand, and Redux app shapes, aliases, theme, data flow, effects, forms |
| `ui-design` | User flows, IA, wireframes, component specs, tokens, responsive rules, UX copy, usability review |
| `zustand` | Typed stores, actions, selectors, `useShallow`, async actions, persist/devtools, slices, reset, testing |
| `redux-saga` | Store, modules, actions, reducers, sagas, selectors, typed hooks, testing |
| `frontend-accessibility` | WCAG 2.2 AA checklist, keyboard flow, focus, forms, ARIA |
| `backend-nestjs` | Modules, controllers, services, DTOs, guards, filters, CORS, config |
| `prisma-postgres` | Schema conventions, migrations, indexes, transactions, raw SQL |
| `database-design` | Domain modeling, keys, normalization, tenancy, lifecycle, partitioning, backups, migration strategy |
| `api-contract` | REST design, status codes, envelopes, pagination, idempotency, separate repos |
| `system-design` | Requirements, boundaries, data ownership, scaling, reliability, observability, deployment, cost |
| `architecture-decision-records` | ADR trigger, template, status lifecycle, review, and examples |
| `testing-vitest-playwright` | Vitest/RTL frontend, Jest/Supertest backend, Playwright E2E, coverage |
| `test-setup` | Vitest/RTL/MSW, Jest/Supertest, Playwright config, scripts, coverage, CI |
| `ci-cd` | GitHub Actions, Yarn cache, test databases, migrations, deploys, rollback |
| `deployment` | Vercel/Render/Railway/Fly.io, Docker, Prisma migrations, CORS, health, smoke tests |
| `observability` | Structured logs, request IDs, metrics, traces, health checks, alerts |
| `auth` | Sessions vs JWT, refresh rotation, cookies, guards, RBAC, tenancy, tests |
| `env-config` | Vite/Nest env schemas, fail-fast startup, `.env.example`, CI/deploy secrets |
| `typescript-standards` | Strict types, boundary validation, unions, errors |
| `web-security` | OWASP, auth, tenancy, validation, secrets, headers, CSRF |
| `performance-web` | Core Web Vitals, React rendering, bundles, N+1, caching |
| `git-workflow` | Conventional Commits, branches, PRs, pre-commit checks |
| `project-quality-gate` | Repo detection, lint, build, tests, Prisma, security, contract review |

### Commands

| Command | Agent | Purpose |
| --- | --- | --- |
| `/design` | `architect` | Produce a system design document and ADR-ready decisions |
| `/ux` | `ui-ux-designer` | Design a screen, flow, or component with wireframes, states, and handoff |
| `/plan` | `planner` | Produce a plan without editing files |
| `/feature` | `build` | Plan and implement a full-stack feature across both repos |
| `/review` | `code-reviewer` | Review the current diff |
| `/test` | `test-engineer` | Add or repair tests |
| `/e2e` | `e2e-runner` | Add or repair Playwright E2E coverage |
| `/fix` | `debugger` | Diagnose and fix a failure |
| `/db-design` | `database-architect` | Design a data model, tenancy strategy, lifecycle, or migration |
| `/db` | `database-reviewer` | Review schema, migration, or query work |
| `/ship` | `build` | Run the pre-merge quality gate and draft the commit |

## How the Patterns Are Applied

### System design

- `/design` routes to the read-only `architect` agent.
- The `system-design` skill covers requirements, context, component boundaries, data ownership, API/async design, scaling, reliability, observability, security, deployment, and cost.
- The default is a modular monolith with separate frontend/backend repos, PostgreSQL as the source of truth, Redis only when measured, BullMQ for jobs, and object storage for files.
- The `architecture-decision-records` skill records significant decisions in `docs/adr/` with a stable template.
- The agent is instructed not to recommend microservices, Kafka, Kubernetes, or a cache without a concrete requirement.

### Database architecture

- `/db-design` routes to the read-only `database-architect` agent for new data models and database strategy.
- The `database-design` skill covers domain modeling, ERDs, keys, normalization, types, tenancy, access-path indexes, lifecycle, partitioning, backups/DR, privacy, and migration strategy.
- `database-reviewer` reviews concrete schemas, migrations, indexes, and queries; it hands off design work to `database-architect`.
- The default is a shared-schema multi-tenant model with `tenant_id`, access-path-driven indexes, and expand → backfill → switch → contract migrations.
- Partitioning, sharding, RLS, and denormalization are recommended only with concrete evidence and operational capacity.

### UI/UX design

- `/ux` routes to the read-only `ui-ux-designer` agent.
- The `ui-design` skill covers user flows, information architecture, screen inventory, wireframes, component specs, design tokens, responsive rules, UX copy, and usability review.
- It matches the existing design system: portfolio theme tokens, Tailwind, MUI, or styled-components.
- `frontend-developer` implements the spec; `frontend-accessibility` verifies WCAG; `performance-web` checks the performance impact.
- The designer does not write code or invent research.

### Testing and delivery

- `test-setup` bootstraps Vitest/RTL/MSW, Jest/Supertest, Playwright, scripts, coverage, and CI commands.
- `/e2e` routes to the `e2e-runner` agent for critical user journeys, auth fixtures, and flake diagnosis.
- `ci-cd` provides GitHub Actions for both repos: Yarn caching, frozen installs, ephemeral PostgreSQL, migrations, and deploy jobs.
- `deployment` covers Vercel/Render/Railway/Fly.io, Docker, Prisma release migrations, CORS, health checks, smoke tests, and rollback.
- `observability` covers structured logs, request IDs, metrics, traces, health checks, and alerts.
- `auth` covers session vs JWT, refresh rotation, cookies, guards, RBAC, tenant isolation, and auth tests.
- `env-config` covers Vite/Nest env schemas, fail-fast startup, `.env.example`, and CI/deploy secrets.

### Portfolio-style frontend

- `AGENTS.md` and `STACK.md` tell the agent to use `src/layouts/sections`, `src/themes`, `src/context`, and the `@src`/`@components`/`@hooks`/`@assets` aliases.
- The frontend agent uses `FunctionComponent<Props>` and default exports, matching the repo.
- The styling rules use Tailwind v4 plus the styled-components theme tokens, and require updating both light and dark themes.
- The motion rules reuse `src/constants/variants` instead of inventing one-off animations.
- The agent is told this is a static site: no Redux, no server data, no router unless asked.

### Zustand frontend

Use Zustand for a **small app**: roughly 1-3 contributors, 1-5 feature domains, and simple async work.

- The `zustand` skill covers typed `create<T>()(...)` stores, colocated actions, atomic selectors, `useShallow`, async actions, `persist`/`devtools`, slices, reset, and testing.
- Domain stores live in `src/stores/`; when one store grows, move to `src/stores/slices/` with a bound store.
- Components select the smallest value; `useShallow` is used for object/array selections.
- Persisted state is limited with `partialize`, with `version` + `migrate` for shape changes.
- The kit recommends Redux/Saga instead when complex multi-step async orchestration or many domains are expected.

### Redux/Saga frontend

Use Redux Toolkit + Redux-Saga for a **large app**: multiple teams, 6+ domains, or complex async workflows.

- The `redux-saga` skill documents the exact `modules/<feature>/{actions,reducers,types}`, `saga/`, `store.ts` layout.
- It shows `configureStore` with `thunk: false` and `createSagaMiddleware`, `combineReducers`, `RootState`, and `AppDispatch`.
- It covers `takeLatest` vs `takeEvery`, `call`/`put`/`all`/`fork`, typed `useAppSelector`/`useAppDispatch`, and how to leave existing `connect` components alone.
- It calls out common pitfalls: a leading space in an action constant, payload/state mismatch, index keys, and `setTimeout` navigation.
- The agent does not add Tailwind to a MUI app or migrate it to `createSlice` without asking.

### NestJS backend

- `STACK.md` and `backend-nestjs` follow the NestJS 11 + Prisma v6 shape.
- Prisma commonly lives in `src/database` with a global `PrismaModule`/`PrismaService`.
- Config commonly uses `registerAs` (`app.config.ts`, `jwt.config.ts`) and `ConfigModule.forRoot`.
- If `main.ts` sets a global `/api` prefix and a `ValidationPipe` with `whitelist`, `forbidNonWhitelisted`, and `transform`, the kit preserves those settings.
- If the backend uses Jest + Supertest (`*.spec.ts` and `test/*.e2e-spec.ts`), the kit keeps it and does not introduce Vitest.
- The kit shows the explicit `FRONTEND_URL` CORS setup for the separate frontend origin.

### Separate backend

- `STACK.md` describes the backend as its own NestJS/Prisma repo.
- CORS is configured explicitly with `FRONTEND_URL`; never `*` with credentials.
- The API contract lives in the backend (`docs/api-contract.md` or OpenAPI), and the frontend consumes it through `VITE_API_URL`.
- `/feature` updates the backend contract first, then the frontend, then verifies both.
- `/ship` detects which repo you are in and runs that repo's gates; a full-stack change needs two passes.

## How the Mechanics Work

### Agents

Agents live in `.opencode/agents/<id>.md`. Frontmatter holds `description`, `mode`, and `permissions`; the body is the system prompt. OpenCode derives the agent ID from the filename.

```md
---
description: Reviews changes for correctness
mode: subagent
permissions:
  - action: edit
    resource: "*"
    effect: deny
---

Review the current changes. Report findings by severity.
```

- `mode: primary` runs as a main session agent.
- `mode: subagent` runs only through the subagent tool.
- `mode: all` can do either.

### Skills

Skills live in `.opencode/skills/<id>/SKILL.md`. The directory name is the skill ID. OpenCode advertises the `name` and `description` to the model and loads the body only when relevant.

```md
---
name: API Contract
description: REST design, errors, pagination, and shared contracts
---

# API Contract
...
```

Keep supporting files beside `SKILL.md` and reference them with relative paths. Skills load with `@<skill-id>` or when the model selects them.

### Commands

Commands live in `.opencode/commands/<name>.md`. The body is the prompt template; `$ARGUMENTS` receives everything after the command.

```md
---
description: Review the current diff
agent: code-reviewer
---

Review the following: $ARGUMENTS
```

### Instructions

`AGENTS.md` and `instructions/STACK.md` hold the always-on rules. They are wired through `opencode.json`:

```json
{
  "instructions": [
    ".opencode/AGENTS.md",
    ".opencode/instructions/STACK.md"
  ]
}
```

This is why you should start OpenCode from the project root when using the portable kit.

### Permissions

The kit asks before touching `.env` files, pushing, hard-resetting, or cleaning, and denies common `rm` recursive/force variants. Read-only agents add their own edit and shell denials. Adjust `opencode.json` or the agent frontmatter to match your risk tolerance.

## Recommended Workflow

```text
/design ──▶ /ux ──▶ /plan  ──▶  /feature  ──▶  /test  ──▶  /e2e  ──▶  /review  ──▶  /ship
 (large)              │              │            │          │
                      ├── /db-design ┘            └──────────┘
                      └── /db ───────┘
                             │
                             └── /fix when something breaks
```

1. **Design** large or cross-cutting changes with `/design`; record significant decisions as ADRs.
2. **Plan** the change and surface unknowns. Identify whether it touches the frontend repo, the backend repo, or both.
3. **Implement** the backend contract first, then the frontend that consumes it.
4. **Test** behavior, including the regression case. Run `/e2e` for critical journeys when Playwright is configured.
5. **Review** the diff; run security and database reviews when relevant.
6. **Ship** through the quality gate in each changed repo with a Conventional Commit.

## Customization

### Add an agent

Create `.opencode/agents/my-agent.md`:

```md
---
description: What it does and when to use it
mode: subagent
---

Your system prompt.
```

Then run `yarn validate`.

### Add a skill

Create `.opencode/skills/my-skill/SKILL.md`:

```md
---
name: My Skill
description: When the model should load this skill
---

Instructions and checklists.
```

Use a lowercase kebab-case directory name. The directory name is the ID.

### Add a command

Create `.opencode/commands/my-command.md`:

```md
---
description: What the command does
agent: code-reviewer
---

Do the thing for: $ARGUMENTS
```

### Change the stack

Edit `.opencode/AGENTS.md` and `.opencode/instructions/STACK.md` first. Then adjust the agent prompts and the relevant skills. If you switch away from NestJS or Prisma, update `backend-developer`, `database-reviewer`, `backend-nestjs`, and `prisma-postgres` together so the guidance stays consistent.

### Package manager

Use **Yarn** everywhere:

```bash
yarn
yarn add <package>
yarn add -D <package>
yarn <script>
yarn <binary>
```

Do not run `npm`, `npx`, `pnpm`, or `bun`. Commit `yarn.lock`; do not create or update `package-lock.json`. If a repository already has a `package-lock.json`, ask before removing it.

For a new project, initialize with Yarn and use Yarn equivalents for scaffolding (`yarn create ...`) so the project starts with a single lockfile.

If you deliberately switch the kit to another package manager later, update `.opencode/AGENTS.md`, `.opencode/instructions/STACK.md`, and every command block in the skills together so the guidance stays consistent.

## Validation

```bash
yarn validate
```

The validator checks:

- `opencode.json` parses, uses V2 fields, and points at real instruction files.
- Every agent has a description, a valid mode, a non-empty prompt, no V1 fields, and valid permission rules.
- Every skill has a `SKILL.md`, a kebab-case ID, a name, a description, and a body.
- Every command has a template, and any `agent` reference resolves.
- Permission effects are valid in both config and agent frontmatter.

Warnings are non-fatal but worth reviewing.

## Relationship to SkillsForOpenCode

This kit borrows the same core mechanics:

- Markdown agents with focused system prompts.
- `SKILL.md` skills with discoverable descriptions.
- Slash commands that route to a specialist agent.
- Always-on project instructions.
- A portable `.opencode` directory.
- Guardrails for security and verification.

It differs deliberately:

- Targets OpenCode **V2** (`agents`, `skills`, `commands`, `permissions`) instead of V1 fields.
- Is curated for one workflow instead of covering every language and domain.
- Assumes separate frontend and backend repos connected by REST.
- Understands the portfolio, Zustand (small app), and Redux/Saga (large app) frontend shapes.
- Adds system design, database architecture, UI/UX design, ADR, testing, CI/CD, deployment, auth, observability, and env-config coverage on top of implementation workflows.
- Fixes the source repo's config bug where commands were nested under `agent` and never registered.
- Adds an installer and a validator.
- Keeps hooks optional: quality checks run through `/ship` instead of hidden automation.

## License

MIT. See [LICENSE](LICENSE).
