---
name: CI/CD
description: "GitHub Actions pipelines for separate React/Vite and NestJS/Prisma repos: Yarn caching, lint/test/build gates, PostgreSQL services, migrations, previews, deploys, and rollback."
---

# CI/CD

Use this skill when adding or fixing continuous integration and delivery for the frontend or backend repo. The two repos deploy independently but must agree on the REST contract.

## Pipeline Goals

Every pull request should prove:

- The lockfile installs reproducibly.
- Lint passes.
- TypeScript/build passes.
- Unit and integration tests pass.
- The production build succeeds.
- The API contract still matches the frontend.
- Migrations are safe and reviewed.

Every deployment should prove:

- The artifact is the one that passed CI.
- Migrations run in the right order.
- A smoke test passes.
- Rollback is possible.

## Frontend Workflow

```yaml
# .github/workflows/ci.yml
name: Frontend CI

on:
  pull_request:
  push:
    branches: [main]

concurrency:
  group: frontend-ci-${{ github.ref }}
  cancel-in-progress: true

permissions:
  contents: read

jobs:
  verify:
    runs-on: ubuntu-latest
    timeout-minutes: 20

    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: yarn

      - run: yarn install --frozen-lockfile
      - run: yarn lint
      - run: yarn test:run
      - run: yarn build

      - name: Upload build
        uses: actions/upload-artifact@v4
        with:
          name: frontend-dist
          path: dist
          retention-days: 7
```

Add Playwright only when the suite exists:

```yaml
      - run: yarn playwright install --with-deps
      - run: yarn test:e2e
        env:
          E2E_BASE_URL: ${{ vars.E2E_BASE_URL }}
```

Use `yarn test:run` in CI, not the watch mode. If the repo has no test script, do not fake the step; add tests first.

## Backend Workflow

```yaml
# .github/workflows/ci.yml
name: Backend CI

on:
  pull_request:
  push:
    branches: [main]

concurrency:
  group: backend-ci-${{ github.ref }}
  cancel-in-progress: true

permissions:
  contents: read

jobs:
  verify:
    runs-on: ubuntu-latest
    timeout-minutes: 25

    services:
      postgres:
        image: postgres:16
        env:
          POSTGRES_USER: postgres
          POSTGRES_PASSWORD: postgres
          POSTGRES_DB: app_test
        ports:
          - 5432:5432
        options: >-
          --health-cmd "pg_isready -U postgres"
          --health-interval 5s
          --health-timeout 5s
          --health-retries 10

    env:
      DATABASE_URL: postgresql://postgres:postgres@localhost:5432/app_test
      NODE_ENV: test

    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: yarn

      - run: yarn install --frozen-lockfile
      - run: yarn prisma generate
      - run: yarn prisma migrate deploy
      - run: yarn lint
      - run: yarn test
      - run: yarn test:e2e
      - run: yarn build
```

Rules:

- Use an ephemeral test database, never a shared staging/production database.
- `prisma migrate deploy` is correct in CI/deploy; `migrate dev` is local-only.
- If tests use Testcontainers, remove the service container and let Testcontainers manage it.
- Keep the test database reset between suites.

## Deploy Workflow

Separate CI from deploy. Deploy only from a protected branch or a manual dispatch.

```yaml
name: Deploy API

on:
  workflow_dispatch:
  push:
    branches: [main]

permissions:
  contents: read

jobs:
  deploy:
    runs-on: ubuntu-latest
    environment: production
    timeout-minutes: 20

    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: yarn
      - run: yarn install --frozen-lockfile
      - run: yarn prisma generate
      - run: yarn build

      - name: Run migrations
        run: yarn prisma migrate deploy
        env:
          DATABASE_URL: ${{ secrets.DATABASE_URL }}

      - name: Deploy
        run: ./scripts/deploy.sh
        env:
          DEPLOY_TOKEN: ${{ secrets.DEPLOY_TOKEN }}
```

- Run the deploy job only after CI passes.
- Run backward-compatible migrations before the new code.
- Smoke-test the deployed URL after release.
- Keep a rollback path: previous image/artifact, feature flag, or forward fix.

## Environments and Secrets

- GitHub Environments: `staging`, `production`, with required reviewers for production.
- Secrets: database URL, JWT keys, Redis URL, S3 credentials, deploy tokens.
- Variables: public base URLs, non-secret configuration.
- Never echo secrets or put them in build artifacts.
- Frontend `VITE_*` values are public; do not put server secrets there.
- Rotate leaked secrets immediately.

## Branch Protection

Require:

- Pull request review.
- Passing CI checks.
- Up-to-date branch.
- No direct pushes to `main`.
- Signed commits if the team uses them.

## Caching and Speed

- `actions/setup-node` with `cache: yarn`.
- `yarn install --frozen-lockfile` for reproducibility.
- Cache Playwright browsers only when the install cost is measurable.
- Cancel superseded runs with `concurrency`.
- Set `timeout-minutes` so a hung job cannot burn hours.

## Contract Safety Across Two Repos

- Frontend CI can run a contract check against the backend's OpenAPI document or a committed `docs/api-contract.md`.
- Backend CI should validate the OpenAPI/schema and run contract tests.
- When a breaking change is unavoidable, deploy the backend in a backward-compatible way first, then the frontend.
- Link the frontend and backend PRs in both descriptions.

## Security

- Pin third-party actions to a commit SHA when the repository requires it.
- Use `permissions: contents: read` unless a job needs more.
- Do not run untrusted pull-request code with production secrets.
- Do not expose secrets to forked PRs.
- Review dependency and lockfile changes.
- Keep the runner and Node version current.

## Anti-Patterns

- Running `npm`/`npx` in a Yarn repo.
- Using `yarn install` without `--frozen-lockfile` in CI.
- Sharing a staging database with tests.
- Running `migrate dev` in CI.
- Deploying on every push without a gate.
- Storing secrets in the repo or build output.
- Ignoring flaky tests instead of fixing them.
- No smoke test after deploy.
- No rollback plan.

## Checklist

- [ ] CI runs on pull requests and `main`.
- [ ] Yarn install is frozen and cached.
- [ ] Lint, tests, and build run.
- [ ] Test database is ephemeral.
- [ ] Migrations are explicit and ordered.
- [ ] Deploy is separate from CI.
- [ ] Secrets use GitHub Environments.
- [ ] Smoke test runs after deploy.
- [ ] Rollback is documented.
- [ ] Branch protection requires the checks.
- [ ] Frontend/backend contract is checked.
