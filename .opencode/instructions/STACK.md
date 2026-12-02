# Stack Conventions

Use this file as the shared contract for the frontend and backend agents. Adapt it to the repository when the repository already has a different convention.

## Two Separate Projects, One REST Contract

The frontend and backend are **separate repositories/projects**, connected through a RESTful API. Do not assume a monorepo, a shared `packages/` folder, or a single `package.json`.

```text
frontend/     separate frontend repo (React + Vite)
backend/      separate backend repo (NestJS + Prisma + PostgreSQL)
```

That diagram shows the relationship, not a folder layout. The two projects may live anywhere on disk and have unrelated names.

Each repo has its own:

- `package.json` and `yarn.lock`.
- ESLint/Prettier/TypeScript config.
- Build, test, and dev commands.
- Environment variables.
- Git history and deployment.

The contract between them is the REST API: base URL, endpoints, request/response shapes, status codes, auth, pagination, and errors.

## Package Manager: Yarn

Always use Yarn in every project:

```bash
yarn                  # install dependencies
yarn add <package>    # add a dependency
yarn add -D <package> # add a dev dependency
yarn <script>         # run a package.json script, e.g. yarn build
yarn <binary>         # run a local binary, e.g. yarn prisma, yarn playwright
```

- Do not run `npm`, `npx`, `pnpm`, or `bun`.
- Commit `yarn.lock`.
- Do not create or update `package-lock.json`. If one already exists, ask before removing it.
- Use the same Yarn version in CI and locally.
- New projects: initialize with Yarn and commit the generated `yarn.lock`. Use Yarn equivalents for scaffolding (`yarn create ...`) instead of npm.

### First, identify the repository

Before running commands, determine which project you are in:

| Signal | Project |
| --- | --- |
| `index.html`, `vite.config.ts`, `src/main.tsx` | Frontend |
| `nest-cli.json`, `prisma/schema.prisma`, `src/main.ts` with `NestFactory` | Backend |
| `src/modules/`, `src/saga/`, `src/store.ts` | Frontend with Redux + Redux-Saga |
| `src/stores/use*.ts` or `src/stores/slices/` | Frontend with Zustand |
| `src/themes/`, `src/layouts/sections/`, `src/context/` | Portfolio-style frontend |

Run scripts from that repo's root. Do not run `yarn build` in the wrong project and assume it covers both.

## Architecture Defaults

- Frontend and backend are separate repos connected by REST.
- Start with a **modular monolith**; extract a service only for proven scaling, ownership, compliance, or failure-isolation needs.
- PostgreSQL is the source of truth. Add Redis only for a measured cache, rate limit, or queue need.
- Use BullMQ or the project's existing runner for background jobs.
- Use S3-compatible object storage and signed URLs for user files.
- Keep API instances stateless so they can scale horizontally.
- Migrations are backward compatible: expand, backfill, switch, then contract.
- Design logs, metrics, traces, health checks, and alerts with the feature, not after the incident.
- Record significant decisions in `docs/adr/` with the `architecture-decision-records` skill.
- Use the `architect` agent and `system-design` skill for new services, scaling, data ownership, or cross-repo architecture.
- Use the `database-architect` agent and `database-design` skill for domain modeling, tenancy, retention, partitioning, backup/DR, and migration strategy.
- Use the `ui-ux-designer` agent and `ui-design` skill for new flows, screens, component specs, design tokens, UX copy, and usability review.

The default scale path is: query/index fixes → caching → connection pooling → read replicas → background workers → horizontal API scaling → partitioning/archival → service extraction. Each step needs a measurement and a trigger.

## Delivery and Operations

- **Tests:** load `test-setup` when adding Vitest/RTL/MSW, Jest/Supertest, or Playwright. Use `e2e-runner`/`/e2e` for critical journeys.
- **CI:** load `ci-cd`; use Yarn with `--frozen-lockfile`, ephemeral test databases, and separate deploy jobs.
- **Deployment:** load `deployment`; deploy the backend compatibly, run migrations as a release step, then deploy the frontend, then smoke-test.
- **Observability:** load `observability`; structured logs, request IDs, health checks, metrics, traces, and alerts are part of the feature.
- **Auth:** load `auth`; use HttpOnly cookies or memory-only access tokens, rotate refresh tokens, enforce object-level authorization and tenant scope server-side.
- **Env:** load `env-config`; validate env at startup, keep secrets server-only, and keep `VITE_API_URL`/CORS aligned.
- **Data architecture:** load `database-design` or use `/db-design` for domain modeling, tenancy, retention, partitioning, backup/DR, and migration strategy.
- **UI/UX:** load `ui-design` or use `/ux` for flows, wireframes, component specs, tokens, UX copy, and usability review.
- **Migrations:** expand → backfill → switch → contract. Never edit an applied migration.

## Frontend Conventions

### Three Frontend Shapes

Use the shape the repository already has. Do not convert one into the other without being asked.

#### A. Portfolio / marketing app

```text
src/
  assets/          fonts, images, icons, index.ts barrels
  components/      Button/ButtonTheme.tsx, Card/Card.tsx
  constants/       navigation, mock data, framer-motion variants
  context/         ThemeContext.tsx, ThemeProvider.tsx
  hooks/           useLocalStorage.ts, useThemeMode.ts, useScrollBar.ts
  layouts/         navigation/, footer/, sections/<section>/
  themes/          default/components/{light,dark}/*.ts, types.ts
  App.tsx
  main.tsx
```

Patterns:

- Path aliases: `@src/*`, `@components/*`, `@hooks/*`, `@utils/*`, `@assets/*`. Use them consistently; do not mix aliases and long relative paths in the same import group.
- Components are typed with `FunctionComponent<Props>` and use default exports, matching the existing files. Do not switch a file to named exports unless the file already does.
- Styling is **Tailwind v4 utilities + styled-components theme tokens**. The theme is typed through `src/themes/types.ts` and `DefaultTheme`; access tokens with `useTheme()` and apply them as class strings. Keep light/dark theme files in sync when adding a token.
- Animation uses `framer-motion` variants centralized in `src/constants/variants`. Reuse existing variants instead of creating one-off motion props.
- Sections are lazy-loaded in `App.tsx` with `Suspense`. Add new sections there.
- Context is for cross-cutting UI concerns such as theme. Do not move server data into context.
- A portfolio-style app is usually a static site. Do not add a backend call, router, or global store unless the task requires it.
- Match the file's indentation; portfolio-style repos often use 4 spaces.

#### B. Data app with Redux Toolkit + Redux-Saga

```text
src/
  components/      shared presentational components
  features/        feature screens connected to Redux
  hooks/           reusable hooks
  modules/
    reducers.ts    combineReducers -> root reducer + RootState
    <feature>/
      actions.ts   action creators
      reducers.ts  reducer + initial state
      types.ts     Actions constants, state, action unions
  pages/           route-level pages
  saga/
    index.ts       rootSaga (all/fork)
    <feature>.ts   workers + watchers (takeLatest/takeEvery)
  store.ts         configureStore + saga middleware + AppDispatch
  types/Redux.ts   shared Action/Response types
```

Patterns:

- `configureStore` uses `combineReducers`, disables `thunk`, and appends `createSagaMiddleware()`.
- Action constants live in a per-feature `Actions` object using the `@feature/ACTION` naming convention.
- Action creators live in `actions.ts`; action unions live in `types.ts`.
- Reducers use a `switch` on `action.type` and return new state. The existing code uses `immutability-helper`; keep it if present. Do not mix in Immer/`createSlice` unless the project is migrating.
- Sagas are generator functions. Workers use `call`, `put`, and `try/catch`; watchers use `takeLatest` (latest request wins) or `takeEvery` (every request matters).
- `rootSaga` composes feature watchers with `all`/`fork`.
- Axios is the HTTP client. Create a small typed wrapper or instance for the API base URL instead of hardcoding URLs in every saga.
- Use `RootState` from the combined reducers and `AppDispatch` from the store. Prefer typed `useAppSelector`/`useAppDispatch` hooks in new code; the existing `connect` components are fine to leave as-is.
- State shape should include `isLoading`, `data`/`list`, and `error` explicitly. Do not use a single boolean for every request.
- Match the file's indentation; Redux/Saga repos often use 2 spaces.

Use the `redux-saga` skill for the full pattern, pitfalls, and testing approach.

#### C. Small app with Zustand

```text
src/
  stores/
    useAuthStore.ts     domain store
    useTaskStore.ts
    useUiStore.ts
  # or, when the store grows:
  stores/
    useBoundStore.ts
    slices/
      authSlice.ts
      taskSlice.ts
```

Patterns:

- Use the curried TypeScript form: `create<State>()(...)`.
- Keep state and actions together in the store.
- Use domain stores for a small app; use the slices pattern only when the store grows.
- Select the smallest value in components. Use `useShallow` for object/array selectors.
- Model `isLoading`, `data`, and `error` explicitly for async actions.
- Use `devtools` as the outermost middleware and `persist` inside it.
- Persist only selected fields with `partialize`; add `version` + `migrate` when the persisted shape changes.
- Keep derived values out of the store; compute them with selectors.
- Reset stores between tests.

Use the `zustand` skill for the full pattern, middleware order, persistence, slices, and testing.

### State Management Decision

| Need | Use |
| --- | --- |
| Theme, modal, sidebar, small UI flags | Local state or context |
| Shared client state in a small app | Zustand |
| Complex async workflows in a large app | Redux Toolkit + Redux-Saga |
| Server list/detail data in a Redux app | Redux Toolkit + Redux-Saga (existing pattern) |
| Server caching with dedupe/refetch/invalidation | The project's data layer; TanStack Query + Zustand if needed |
| Form draft | Local state or the project's form library |

Choose by project size:

- **Small:** 1-3 contributors, about 1-5 feature domains, simple async work → Zustand.
- **Big:** multiple teams or 4+ contributors, 6+ domains, complex async orchestration → Redux Toolkit + Redux-Saga.
- **Unsure on a new app:** start Zustand only if you do not expect the big signals soon; otherwise start with Redux/Saga.

Do not use Redux and Zustand for the same domain. Do not add Redux to a portfolio-style static site. Do not add a second data-fetching library to a Redux app without asking.

### API Layer in the Frontend

- Base URL comes from `import.meta.env.VITE_API_URL` (or the project's existing env name). Never hardcode `http://localhost:3000` in components.
- Keep HTTP calls in `src/api/`, `src/services/`, or the feature's `api.ts`. Do not call axios directly from presentational components.
- Normalize errors once: network error, HTTP error with a safe message, validation error with field details.
- Model loading, empty, error, and success states.
- Include credentials/tokens according to the backend's auth design. Do not put secrets in `VITE_*` variables.
- When the API contract changes, update the frontend types and the backend DTOs together.

### Styling Rules

- **Portfolio-style repo:** Tailwind v4 + styled-components theme. Use existing theme tokens; do not hardcode colors that already exist in the theme.
- **MUI app:** MUI 6 + styled-components. Use MUI primitives for complex controls and styled-components for layout when the file already does.
- Do not introduce Tailwind into a MUI app or MUI into a portfolio-style app unless asked.
- Keep dark/light theme tokens in sync.
- Avoid inline styles except for dynamic values that cannot be classes.

### React 19 and Vite

- Function components and hooks.
- Use `lazy`/`Suspense` for route or section-level code splitting where the app already does.
- Use `useTransition`/`useDeferredValue` for expensive non-urgent updates when appropriate.
- Do not add Next.js directives (`"use client"`, `"use server"`) to a Vite app.
- Keep `import.meta.env.VITE_*` values public-only.

### Frontend Testing

Some frontend repos have no test setup. Do not pretend they do.

- If tests exist, use Vitest + React Testing Library.
- If they do not exist and the task warrants tests, propose adding Vitest + RTL and a `test` script before writing tests.
- If the app uses Zustand, reset stores between tests (`getInitialState()` or the official reset mock).
- If the app uses Redux/Saga, test reducers and sagas directly and reset the store between tests.
- Add Playwright only when the project is ready for E2E.

## Backend Conventions

### Project Shape

```text
src/
  main.ts
  app.module.ts
  common/          filters, guards, interceptors, decorators
  config/          app.config.ts, jwt.config.ts via registerAs
  database/        PrismaModule and PrismaService (a common location; adapt to the repo)
  modules/
    tasks/
      tasks.module.ts
      tasks.controller.ts
      tasks.service.ts
      dto/
      domain/
prisma/
  schema.prisma
  migrations/
  seed.ts
```

### Module Rules

- Controllers parse transport concerns and delegate.
- Services own business rules, ownership, and transactions.
- DTOs define and validate the public contract.
- Guards handle authentication and coarse authorization; services enforce ownership and tenancy.
- Exception filters map domain errors to safe HTTP responses.
- Interceptors handle response shaping, logging, and timing.

### CORS for the Separate Frontend

The frontend and backend run on different origins in development and production. Configure CORS explicitly. If the backend does not enable it yet, add it when the frontend connects:

```ts
app.enableCors({
  origin: process.env.FRONTEND_URL?.split(",") ?? ["http://localhost:5173"],
  credentials: true,
  methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
});
```

- Never use `origin: "*"` with credentials.
- Keep the allowed origins in environment configuration.
- Test the preflight path for cookie-based auth.
- Set a global API prefix (for example `/api`) and keep it consistent with the frontend base URL. If the repo already calls `app.setGlobalPrefix('api')`, reuse that prefix.

### Configuration with registerAs

```ts
// src/config/app.config.ts
import { registerAs } from "@nestjs/config";

export default registerAs("app", () => ({
  port: parseInt(process.env.PORT ?? "3000", 10) || 3000,
  nodeEnv: process.env.NODE_ENV || "development",
}));
```

- Register config with `ConfigModule.forRoot({ isGlobal: true, load: [appConfig, jwtConfig] })`.
- Access values through `ConfigService`, not scattered `process.env`.
- Add a `FRONTEND_URL` config entry for CORS.

### Global ValidationPipe

If `main.ts` already applies a global pipe, keep its settings:

```ts
app.useGlobalPipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }),
);
```

Keep DTOs decorated with `class-validator`; do not bypass the global pipe.

### API Contract

Use the `api-contract` skill. At minimum, keep:

- A list of endpoints and methods.
- Request and response DTOs.
- Status codes and the error envelope.
- Auth requirements and roles.
- Pagination and filter parameters.

If both repos can consume OpenAPI, generate or share types from it. If they cannot, keep a `docs/api-contract.md` in the backend repo and copy only the necessary client types into the frontend, with a note about the source of truth.

### Prisma

- `PrismaService` extends `PrismaClient` and manages the Nest lifecycle.
- Use `select`/`include` deliberately.
- Use `$transaction` for multi-write invariants.
- Use `Prisma.sql`/tagged templates for raw SQL.
- Migrations are versioned; never edit an applied migration.
- Run `prisma validate`, `migrate status`, and `generate` after schema changes.

### Backend Testing

Jest-configured NestJS repos use **Jest + Supertest**. Use the existing setup:

- Unit tests (`*.spec.ts`) for services with Prisma mocked at the boundary.
- E2E tests under `test/` with Supertest and the Nest `TestingModule`.
- API tests for auth, validation, ownership, not-found, conflict, and happy paths.
- Do not introduce Vitest into a Jest-configured backend unless the project is migrating.

If a backend has no test setup, propose the setup the project already leans toward rather than adding a second runner.

## Verification Commands

Run the commands for the repo you changed.

### Frontend

```bash
yarn lint
yarn build        # Vite apps commonly use "tsc -b && vite build"; this is the typecheck + build gate
yarn test         # only if a test script exists
yarn test:e2e     # only if Playwright is configured
```

There is no separate `typecheck` script in the current Vite repos; `tsc -b` runs as part of `build`. Do not claim a `typecheck` script exists if it does not.

### Backend

```bash
yarn lint
yarn test         # Jest
yarn test:e2e     # Jest + Supertest
yarn build        # nest build
yarn prisma validate
yarn prisma migrate status
```

A NestJS repo may not have a separate `typecheck` script; `nest build` performs the TypeScript build. Do not claim a typecheck script exists if it does not.

### Both repos for a full-stack change

1. Change the backend contract and tests.
2. Run the backend gates.
3. Update the frontend client/types and tests.
4. Run the frontend gates.
5. Manually smoke-test the integration point (CORS, auth, error shape).

If a script is missing, inspect `package.json` and use the closest equivalent. Do not invent commands.
