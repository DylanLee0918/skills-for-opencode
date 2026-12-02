---
description: Generate, maintain, and run Playwright E2E coverage for critical user journeys
agent: e2e-runner
---

Add or repair E2E coverage for:

$ARGUMENTS

Load `@test-setup` for Playwright configuration and `@system-design` if the flow crosses both repos.

1. Inspect the existing Playwright setup, scripts, auth fixtures, seed data, and backend test database strategy.
2. If Playwright is not configured, propose the setup (`yarn add -D @playwright/test`, browser install, config, scripts) and explain the cost before adding it.
3. Cover only the critical journeys: auth, the primary CRUD flow, permissions/tenancy, revenue-critical paths, and key error states.
4. Use role/label locators, web-first assertions, API-seeded data, unique test data, and `storageState` for auth.
5. Run the focused spec, then the E2E suite. Use Yarn, never npm/npx.
6. Report what passed, what was skipped, and any flakiness or missing CI wiring.

Do not test every edge case in E2E; recommend unit/integration coverage for those. Do not weaken assertions or delete tests to make the suite pass. Do not commit test artifacts.
