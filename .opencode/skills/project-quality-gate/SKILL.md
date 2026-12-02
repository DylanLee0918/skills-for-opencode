---
name: Project Quality Gate
description: Pre-merge verification checklist and command discovery for React/Vite and NestJS projects, including lint, typecheck, tests, build, Prisma, security, and diff review.
---

# Project Quality Gate

Use this skill before declaring a task complete, opening a PR, or merging.

## First: Which Repo?

Frontend and backend are separate projects. Run the gate in the repo you changed.

| Signal | Project |
| --- | --- |
| `index.html`, `vite.config.ts`, `src/main.tsx` | Frontend |
| `nest-cli.json`, `prisma/schema.prisma`, `NestFactory` | Backend |

A full-stack change needs two gate runs and one integration smoke test.

## Discover the Real Commands

Never assume scripts exist. Inspect `package.json` first:

```bash
node -e "const p=require('./package.json'); console.log(p.scripts)"
```

Map the project's scripts to these gates:

| Gate | Common script | Fallback |
| --- | --- | --- |
| Lint | `lint` | `eslint .` |
| Typecheck | `typecheck` / `tsc --noEmit` | `yarn tsc --noEmit` |
| Unit tests | `test` | `vitest run` |
| Integration/E2E | `test:e2e` | `playwright test` |
| Build | `build` | `vite build` / `nest build` |
| Prisma | `prisma validate`, `prisma migrate status` | `yarn prisma ...` |

Many Vite repos have no `typecheck` or `test` script. Their `build` runs `tsc -b && vite build`. Do not claim a gate that does not exist.

If a gate does not exist, say so. Do not invent a command and report it as passing.

## Gate 1: Diff Review

```bash
git status
git diff
git diff --staged
```

- Only intended files changed.
- No secrets, `.env`, coverage, build output, or editor files.
- No debug logs, commented-out code, or unrelated formatting.
- No generated files unless the project commits them.

## Gate 2: Lint and Format

```bash
yarn lint
yarn prettier --check .
```

- Fix real lint errors.
- Do not disable rules to hide a problem.
- Formatting-only changes should be separate from behavior changes.

## Gate 3: Typecheck

```bash
yarn typecheck    # only if the script exists
# or
yarn tsc --noEmit
```

- Many Vite and NestJS repos have no separate `typecheck` script. Their `build` performs the TypeScript check (`tsc -b` / `nest build`). Do not claim a typecheck script exists.
- No `any` introduced.
- No `@ts-ignore`/`@ts-expect-error` without a documented reason.
- No weakened compiler settings.

## Gate 4: Tests

```bash
# Frontend, if configured
yarn test

# Backend (Jest)
yarn test
yarn test:cov
yarn test:e2e
```

- New behavior has tests.
- Bug fixes have a regression test.
- No skipped tests without a linked issue.
- No weakened assertions.
- Flaky tests are reported, not retried into silence.
- If the repo has no test setup, state that and do not claim a test gate.
- If the app uses Zustand, reset stores between tests and avoid whole-store subscriptions in components.
- If the app uses Redux/Saga, check the action constants and loading/error branches.

## Gate 5: Build

```bash
yarn build
```

- The production build succeeds.
- No client bundle contains server secrets.
- Bundle size regressions are noted.

## Gate 6: Database

```bash
yarn prisma validate
yarn prisma format --check
yarn prisma migrate status
yarn prisma generate
```

- Schema is valid and formatted.
- Migration history is clean.
- Destructive migrations have a staged plan.
- New data models have a documented access-pattern/index plan and, when significant, an ADR.
- Tenancy is enforced in every changed query.
- The generated client is current.

## Gate 7: Security

- No hardcoded secrets or tokens.
- Auth and object-level authorization on changed routes.
- Tenant scoping on changed queries.
- Input validated at the boundary.
- No unsafe SQL or HTML.
- CORS/CSRF/rate limits/headers appropriate for the change.
- Errors do not leak internals.
- `yarn audit` reviewed if dependencies changed.

## Gate 8: Contract and Docs

- Public API changes reflected in OpenAPI or `docs/api-contract.md`.
- Frontend types updated for backend DTO changes.
- CORS, auth headers, and error envelope verified across the two origins.
- State management choice is documented and not mixed (Zustand vs Redux/Saga).
- UI changes cover loading, empty, error, success, responsive, and permission states.
- UI copy and component specs match the design; accessibility was checked.
- Significant architecture decisions have an ADR in `docs/adr/`.
- Migration/rollout notes written.
- README or runbook updated when behavior or setup changed.
- No duplicated docs in the wrong place.

## Gate 9: Delivery Readiness

- CI workflow updated for new commands, services, env vars, or migrations.
- Yarn `--frozen-lockfile` is used in CI.
- Environment variables are validated at startup and documented in `.env.example`.
- Health/readiness endpoint exists if this is a deployable service.
- Migration order and rollback are documented.
- Logs, metrics, and alerts cover the new path.
- Auth and tenant checks are server-side.
- A smoke test covers the deployed path.

## Gate 10: Manual Smoke Test

When the change is user-facing:

- Load the affected page/flow.
- Check loading, empty, error, and success states.
- Check keyboard navigation and narrow viewport.
- Check the primary happy path and one failure path.
- Check the browser console for errors.

## Report Format

```md
## Quality Gate

| Gate | Command | Result |
| --- | --- | --- |
| Lint | `yarn lint` | PASS |
| Typecheck | `yarn build` (no typecheck script) | PASS |
| Unit tests | `yarn test` | PASS (42) |
| E2E | `yarn test:e2e` | SKIPPED (no browser) |
| Build | `yarn build` | PASS |
| Prisma | `yarn prisma validate` | PASS |
| Delivery | CI/env/health/rollback | PASS |

## Notes

- ...
```

Be exact about what ran, what passed, what failed, and what was skipped. “Should pass” is not a result.
