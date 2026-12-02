---
name: Testing with Vitest, Jest, and Playwright
description: "Practical testing strategy for React/Vite and NestJS using the repo's runner: Vitest or Jest, React Testing Library, MSW, Supertest, Playwright E2E, fixtures, and coverage."
---

# Testing with Vitest, Jest, and Playwright

Use this skill when adding tests, repairing a suite, or deciding what to test. For initial configuration and scripts, load the `test-setup` skill.

## Runner Selection

Use the runner already in the repo:

| Project | Runner |
| --- | --- |
| Frontend with a test setup | Vitest + React Testing Library |
| Jest-configured NestJS backend | Jest + Supertest |
| Repository with no test setup | Propose the runner that matches the ecosystem; do not add a second runner |

Do not introduce Vitest into a Jest-configured backend or Jest into a Vitest-configured frontend without a migration reason.

## Test Pyramid

| Level | Tool | What it proves |
| --- | --- | --- |
| Unit | Vitest | Pure logic, validation, formatting, reducers, services with mocked I/O |
| Component | Vitest + React Testing Library | User-visible rendering, interaction, state, error/empty/loading |
| Integration | Vitest or Jest + Nest TestingModule | Controller/service/guard/DTO wiring, database boundaries |
| E2E | Playwright | Critical user journeys through the real app |

Prefer the lowest level that can catch the defect. Use E2E for journeys, not every permutation.

## Vitest Setup

```ts
// vitest.config.ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "jsdom",
    setupFiles: ["./tests/setup.ts"],
    restoreMocks: true,
    clearMocks: true,
    coverage: {
      provider: "v8",
      reporter: ["text", "html", "lcov"],
      exclude: ["**/*.d.ts", "**/dist/**", "**/node_modules/**"],
    },
  },
});
```

- Use `restoreMocks` and `clearMocks` to prevent cross-test leakage.
- Use fake timers only where time is the behavior under test.
- Keep setup files free of global business state.

## Unit Tests

```ts
import { describe, expect, it } from "vitest";
import { calculateTotal } from "./calculate-total";

describe("calculateTotal", () => {
  it("sums line items", () => {
    expect(calculateTotal([{ price: 1000, qty: 2 }])).toBe(2000);
  });

  it("rejects negative quantities", () => {
    expect(() => calculateTotal([{ price: 1000, qty: -1 }])).toThrow();
  });
});
```

- One behavior per test.
- Name the behavior, not the method.
- Cover boundaries and error paths.
- Avoid snapshot tests for logic.

## React Component Tests

```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import { TaskForm } from "./task-form";

it("submits a trimmed title", async () => {
  const user = userEvent.setup();
  const onSubmit = vi.fn();
  render(<TaskForm onSubmit={onSubmit} />);

  await user.type(screen.getByLabelText(/title/i), "  Write tests  ");
  await user.click(screen.getByRole("button", { name: /save/i }));

  expect(onSubmit).toHaveBeenCalledWith({ title: "Write tests" });
});
```

Rules:

- Query by role, label, or text. Use `data-testid` only when no user-facing query works.
- Use `userEvent`, not `fireEvent`.
- Test what the user sees and what crosses the component boundary.
- Cover loading, empty, error, and success.
- Do not assert on internal hook state or class names.
- Use `findBy*`/`waitFor` for async UI; never arbitrary sleeps.

## Network Mocking

Prefer MSW at the HTTP boundary:

```ts
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";

export const server = setupServer(
  http.get("/api/tasks", () => HttpResponse.json({ data: [] })),
);
```

- Reset handlers between tests.
- Mock the contract, not the component's internals.
- Add a test for the error path, not only the happy path.

## NestJS Tests

```ts
import { Test } from "@nestjs/testing";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TasksService } from "./tasks.service";
import { PrismaService } from "../../database/database.service";

describe("TasksService", () => {
  let service: TasksService;
  const prisma = {
    task: {
      updateMany: vi.fn(),
      findFirst: vi.fn(),
    },
  };

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [TasksService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = moduleRef.get(TasksService);
  });

  it("does not update another tenant's task", async () => {
    prisma.task.updateMany.mockResolvedValue({ count: 0 });

    await expect(
      service.update({ tenantId: "t1" } as never, "task-1", { title: "x" }),
    ).rejects.toMatchObject({ code: "TASK_NOT_FOUND" });
  });
});
```

A Jest-configured backend uses Jest + Supertest. The structure above is the same; replace `vi.fn()` with `jest.fn()` and keep the existing `test/jest-e2e.json` setup. Do not introduce Vitest into a Jest backend.

- Integration tests should use a disposable PostgreSQL database or Testcontainers when the project supports it.
- Reset data between tests.
- Test authorization and ownership, not only the happy path.
- Test transaction rollback by failing mid-transaction.

## Zustand Tests

Reset Zustand stores between tests so state does not leak:

```ts
import { beforeEach } from "vitest";
import { useTaskStore } from "./useTaskStore";

beforeEach(() => {
  useTaskStore.setState(useTaskStore.getInitialState(), true);
});
```

- Test store logic directly with `getState()` / `setState()`.
- Set store state before rendering a component.
- Mock the network with MSW, not the store.
- For many stores, use the official `__mocks__/zustand.ts` reset mock from the Zustand testing guide.
- See the `zustand` skill for store, persistence, and selector patterns.

## Playwright E2E

```ts
import { expect, test } from "@playwright/test";

test("user creates a task", async ({ page }) => {
  await page.goto("/tasks");
  await page.getByRole("button", { name: /new task/i }).click();
  await page.getByLabel(/title/i).fill("Ship the feature");
  await page.getByRole("button", { name: /save/i }).click();

  await expect(
    page.getByRole("row", { name: /ship the feature/i }),
  ).toBeVisible();
});
```

- Use role/label locators and web-first assertions.
- Seed data through the API or fixtures.
- Use unique data per test and clean up.
- Capture trace/screenshot on failure in CI.
- Keep the number of E2E specs small and critical.
- Test auth once at the fixture level, not by logging in through the UI every time.

## Flakiness

Common causes:

- Fixed sleeps and races.
- Shared database state or test ordering.
- Real network calls.
- Animations and transitions.
- Time zones and locale.
- Non-deterministic IDs or random values.

Fix the cause. Do not add retries to hide flakiness unless the project already accepts retries for infrastructure reasons.

## Coverage

- Coverage is a diagnostic, not a target.
- Prioritize business rules, authorization, validation, error handling, and critical UI states.
- Do not write assertion-free tests to raise the number.
- Report the coverage delta and the meaningful gaps.

## Commands

```bash
# Frontend, if a test script exists
yarn test
yarn test --coverage
yarn playwright test

# Backend (Jest)
yarn test
yarn test:cov
yarn test:e2e
```

Use the repository's actual scripts. The current Vite and Nest projects do not have a separate `typecheck` script; their build covers it. Report blocked suites and why.
