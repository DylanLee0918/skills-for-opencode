---
name: Git Workflow
description: Conventional Commits, branch naming, small reviewable PRs, pre-commit checks, changelog notes, and safe git practices for feature work.
---

# Git Workflow

Use this skill when preparing commits, branches, or pull requests.

## Branch Naming

Use a short, typed branch name:

```text
feat/task-filters
fix/tenant-scope-on-update
refactor/auth-guard
test/checkout-e2e
chore/upgrade-prisma
```

- One logical change per branch.
- Keep the branch focused; split unrelated work.
- Rebase or merge from the main branch according to the project's policy. Do not force-push a shared branch.

## Conventional Commits

Format:

```text
<type>(<scope>): <description>

[optional body]

[optional footer]
```

Types:

| Type | Use |
| --- | --- |
| `feat` | New user-visible capability |
| `fix` | Bug fix |
| `refactor` | Behavior-preserving restructuring |
| `perf` | Performance improvement |
| `test` | Tests only |
| `docs` | Documentation only |
| `chore` | Tooling, deps, config |
| `ci` | CI/CD changes |
| `build` | Build system changes |

Examples:

```text
feat(tasks): add cursor pagination to task list
fix(api): scope task updates by tenant
refactor(web): extract task filters into a hook
test(api): cover cross-tenant update rejection
docs: document the local Prisma setup
```

Rules:

- Imperative mood, lowercase description, no trailing period.
- Keep the subject under ~72 characters.
- Explain *why* in the body when it is not obvious.
- Reference issues in the footer when the project does: `Refs: #123`.
- Do not use vague messages like `fix stuff` or `updates`.

## Before Committing

Run the scripts that exist in the repo you changed.

```bash
# Frontend
yarn lint
yarn build        # tsc -b && vite build
yarn test         # only if a test script exists

# Backend (Jest)
yarn lint
yarn test         # Jest
yarn test:e2e     # Jest + Supertest
yarn build        # nest build
```

For database changes, also:

```bash
yarn prisma validate
yarn prisma migrate status
```

There is no separate `typecheck` script in the current Vite or Nest repos; their build performs the TypeScript check.

Check the diff:

```bash
git status
git diff --staged
```

- No secrets, `.env` files, coverage output, or build artifacts.
- No unrelated formatting churn.
- No commented-out code or debug logs.
- No generated files unless the project commits them intentionally.

## Commit Hygiene

- Stage intentionally; avoid `git add -A` when unrelated files are present.
- One logical change per commit; a commit should build and pass tests.
- Do not rewrite pushed history on shared branches without explicit approval.
- Never force-push `main`, `master`, or a release branch.
- Use `git stash` carefully; confirm what is stashed before switching context.

## Pull Requests

A good PR:

- Has a title in Conventional Commit style.
- States the problem and the approach.
- Lists the user-visible behavior change.
- Includes a test plan with commands and results.
- Calls out migrations, breaking changes, rollout, and rollback.
- Links the issue or design doc.
- Keeps the diff reviewable; split large changes.

Template:

```md
## What

## Why

## How

## Test Plan

- [ ] `yarn lint`
- [ ] `yarn build` (includes the TypeScript check)
- [ ] `yarn test` (if the repo has a test script)
- [ ] Manual: <flow>

## Risks

## Screenshots / Recordings

## Migration / Rollout
```

## Reviewing a PR

- Read the description and linked issue first.
- Review the diff in logical chunks.
- Check tests and the test plan.
- Verify authorization, validation, and error paths.
- Ask for clarification instead of assuming intent.
- Distinguish blocking findings from suggestions.

## Release Notes

- Group by type: features, fixes, performance, breaking changes.
- Mention migrations and required environment changes.
- Credit contributors when the project does.
- Keep internal-only notes out of user-facing changelogs.

## Safety

- Never commit secrets. If one is committed, rotate it and clean history with the team.
- Do not run destructive commands (`reset --hard`, `clean -fd`, force-push) without explicit approval.
- Back up uncommitted work before risky operations.
- Confirm the current branch before committing or pushing.
