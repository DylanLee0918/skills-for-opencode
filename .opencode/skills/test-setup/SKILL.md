---
name: Test Setup
description: "Bootstrap and maintain tests for React/Vite frontends and NestJS backends: Vitest, React Testing Library, MSW, Jest, Supertest, Playwright, scripts, coverage, and CI."
---

# Test Setup

Use this skill when a project has no test setup, when tests exist but the configuration is broken, or when a new test layer is needed.

The current portfolio and small Zustand apps may have no tests; `nestjs-series` already uses Jest + Supertest. Add only the layer the project needs.

## Choose the Layers

| Layer | Frontend | Backend |
| --- | --- | --- |
| Unit | Vitest | Jest or Vitest |
| Component | Vitest + React Testing Library | — |
| Integration | Vitest + MSW | Nest `TestingModule` + Supertest |
| E2E | Playwright | Playwright or API tests |
| Coverage | Vitest V8 | Jest coverage |

Do not introduce a second runner into a project that already has one.

## Frontend: Vitest + RTL + MSW

### Install

```bash
yarn add -D vitest @testing-library/react @testing-library/jest-dom @testing-library/user-event jsdom @vitest/coverage-v8 msw
```

If the project uses Vite, keep the Vite plugins so Tailwind/aliases work.

### Config

```ts
// vitest.config.ts
import { defineConfig, mergeConfig } from "vitest/config";
import viteConfig from "./vite.config";

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: "jsdom",
      globals: true,
      setupFiles: ["./tests/setup.ts"],
      restoreMocks: true,
      clearMocks: true,
      coverage: {
        provider: "v8",
        reporter: ["text", "html", "lcov"],
        exclude: ["**/*.d.ts", "**/dist/**", "**/node_modules/**"],
      },
    },
  }),
);
```

If `viteConfig` is a function or the merge causes issues, create a standalone config with `@vitejs/plugin-react` instead.

### Setup file

```ts
// tests/setup.ts
import "@testing-library/jest-dom/vitest";
import { afterAll, afterEach, beforeAll } from "vitest";
import { server } from "./msw/server";

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
```

### MSW

```ts
// tests/msw/server.ts
import { setupServer } from "msw/node";

export const server = setupServer();
```

Add handlers per test or in `tests/msw/handlers.ts`. Mock the HTTP boundary, not hooks or components.

### Scripts

```json
{
  "scripts": {
    "test": "vitest",
    "test:run": "vitest run",
    "test:coverage": "vitest run --coverage"
  }
}
```

Use `yarn test:run` and `yarn test:coverage` in CI. `yarn test` is the watch mode.

### Aliases

If the app uses `@src`, `@components`, etc., mirror them in the Vitest config or let `mergeConfig(viteConfig, ...)` pick them up.

### Zustand tests

Reset stores between tests:

```ts
import { beforeEach } from "vitest";
import { useTaskStore } from "@src/stores/useTaskStore";

beforeEach(() => {
  useTaskStore.setState(useTaskStore.getInitialState(), true);
});
```

For many stores, use the official `__mocks__/zustand.ts` reset mock.

### Redux/Saga tests

- Test reducers directly with plain action objects.
- Test sagas with `redux-saga-test-plan` (`expectSaga`) or `runSaga`.
- Test connected components with a real store or a test store; reset it between tests.
- Do not assert on private implementation details.

```ts
import { expectSaga } from "redux-saga-test-plan";
import { getPokemon } from "@src/saga/pokemon";
import { Actions } from "@src/modules/pokemon/types";

it("dispatches fulfilled", async () => {
  await expectSaga(getPokemon)
    .provide([[call(api.get, "/pokemon"), { data: { results: [] } }]])
    .put({ type: Actions.GET_POKEMON_FULFILLED, payload: [] })
    .run();
});
```

## Backend: Jest + Supertest

`nestjs-series` already has this setup. If a backend does not:

```bash
yarn add -D jest ts-jest @types/jest @nestjs/testing supertest @types/supertest
```

Keep the Nest scripts:

```json
{
  "scripts": {
    "test": "jest",
    "test:cov": "jest --coverage",
    "test:e2e": "jest --config ./test/jest-e2e.json"
  }
}
```

### Unit test

```ts
import { Test } from "@nestjs/testing";
import { PrismaService } from "../../database/database.service";
import { TasksService } from "./tasks.service";

describe("TasksService", () => {
  it("rejects another tenant", async () => {
    const prisma = { task: { updateMany: jest.fn().mockResolvedValue({ count: 0 }) } };
    const moduleRef = await Test.createTestingModule({
      providers: [TasksService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    await expect(
      moduleRef.get(TasksService).update({ tenantId: "t1" } as never, "task-1", { title: "x" }),
    ).rejects.toMatchObject({ code: "TASK_NOT_FOUND" });
  });
});
```

### E2E test

Use Supertest against the Nest app. Point `DATABASE_URL` at a disposable PostgreSQL database or Testcontainers. Reset data between tests.

```ts
import request from "supertest";
import { Test } from "@nestjs/testing";
import { AppModule } from "../src/app.module";

it("rejects unauthenticated access", async () => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication();
  await app.init();

  await request(app.getHttpServer()).get("/api/tasks").expect(401);
  await app.close();
});
```

## Playwright E2E

### Install

```bash
yarn add -D @playwright/test
yarn playwright install
```

In CI, use `yarn playwright install --with-deps`.

### Config

```ts
// playwright.config.ts
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [["html"], ["github"]] : [["list"]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:5173",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "setup", testMatch: /auth\.setup\.ts/ },
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], storageState: "e2e/.auth/user.json" },
      dependencies: ["setup"],
    },
  ],
  webServer: {
    command: "yarn dev",
    url: "http://localhost:5173",
    reuseExistingServer: !process.env.CI,
  },
});
```

Scripts:

```json
{
  "scripts": {
    "test:e2e": "playwright test"
  }
}
```

Use `e2e/.auth/` and `playwright-report/` in `.gitignore`.

## Coverage

- Aim for meaningful coverage of business rules, auth, validation, error paths, and critical UI states.
- Start with a low threshold and raise it deliberately; do not add assertion-free tests.
- Use coverage as a diagnostic, not a target.
- Exclude generated code, config, and type-only files.

## CI

Run in this order:

```bash
yarn install --frozen-lockfile
yarn lint
yarn test:run
yarn test:coverage
yarn build
yarn test:e2e   # if configured and the environment is ready
```

For the backend:

```bash
yarn lint
yarn test
yarn test:e2e
yarn build
```

Use Yarn, never npm/npx.

## Common Mistakes

- Adding Vitest to a Jest backend, or Jest to a Vitest frontend.
- Testing implementation details instead of behavior.
- Mocking the store or hook under test instead of the network boundary.
- Shared state leaking between tests.
- Fixed sleeps in Playwright.
- Testing every edge case in E2E.
- Adding a coverage threshold before the suite is meaningful.
- Starting tests without seeding/cleaning the database.
- No CI run for the test script.

## Verification

```bash
yarn test:run
yarn test:coverage
yarn test:e2e
yarn build
```

Report what ran, what passed, what was skipped, and what still needs setup.
