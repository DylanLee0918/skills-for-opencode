---
description: Review a Prisma schema change, migration, index, or slow query
agent: database-reviewer
---

Review the database work:

$ARGUMENTS

Inspect the Prisma schema, migration history, proposed migration, and the queries that touch the changed models. Use Yarn for Prisma commands (`yarn prisma validate`, `yarn prisma migrate status`); do not run `npm`, `npx`, `pnpm`, or `bun`.

Check:

- Modeling: keys, relations, nullability, enums, money, timestamps.
- Integrity: foreign keys, uniqueness, tenant-scoped constraints, cascades.
- Indexes: foreign keys, filters, sorts, composite order, redundant indexes.
- Migration safety: destructive changes, backfills, required columns, concurrent index creation, rollback.
- Queries: pagination, select/include, N+1, transactions, raw SQL parameters, tenant scoping.
- Concurrency: races, lost updates, idempotency, isolation.

Use `@prisma-postgres` for patterns. Do not edit files. Report findings with the model/query/migration line, impact, and fix. End with the summary table and verdict: PASS, WARN, or BLOCK.
