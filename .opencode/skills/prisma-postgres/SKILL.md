---
name: Prisma + PostgreSQL
description: Prisma v6 schema design, migrations, relations, indexes, transactions, raw SQL safety, and PostgreSQL performance patterns.
---

# Prisma v6 + PostgreSQL

Use this skill when changing the Prisma schema, writing queries, or reviewing migrations. For domain modeling, tenancy strategy, retention, partitioning, backup/DR, and database scaling, load the `database-design` skill or use `/db-design`.

## Schema Conventions

```prisma
model Task {
  id        String   @id @default(uuid()) @db.Uuid
  tenantId  String   @map("tenant_id") @db.Uuid
  title     String   @db.VarChar(200)
  status    TaskStatus @default(TODO)
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(3)
  updatedAt DateTime @updatedAt @map("updated_at") @db.Timestamptz(3)

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@index([tenantId, status, createdAt])
  @@map("tasks")
}
```

Guidelines:

- Consistent table/column mapping (`snake_case` in PostgreSQL, camelCase in Prisma) if the project uses it.
- UUID/ULID for public IDs when enumeration or distributed creation matters.
- Foreign keys with explicit `onDelete`/`onUpdate`.
- `Decimal` or integer minor units for money. Never `Float`.
- `DateTime @db.Timestamptz` for timestamps.
- Enums or constrained strings for status.
- JSONB only for genuinely schemaless data.
- Soft delete must be applied consistently and excluded deliberately.

## Integrity

- Unique constraints express real invariants.
- Tenant-scoped uniqueness includes `tenantId`.
- Check constraints enforce ranges or mutually exclusive states where Prisma cannot express them.
- Cascades are intentional; deleting audit data silently is a red flag.
- Do not rely on read-then-write checks for uniqueness; use a unique constraint and handle the conflict.

## Indexes

Index for real query patterns:

- Foreign keys used in joins/filters.
- Columns used in `where`, `orderBy`, and cursor pagination.
- Composite order: equality columns first, then range/sort.
- Partial indexes for common filters.
- Trigram/full-text indexes for search.

Avoid:

- Indexing every column.
- Redundant indexes that duplicate a leftmost prefix.
- Low-selectivity single-column indexes without evidence.

## Migrations

```bash
yarn prisma validate
yarn prisma format
yarn prisma migrate dev --name add_task_status_index
yarn prisma migrate status
yarn prisma generate
```

Rules:

- Never edit an applied migration.
- Review generated SQL before committing.
- Destructive changes require a staged plan:
  1. Add nullable/defaulted column.
  2. Backfill in batches.
  3. Switch reads/writes.
  4. Enforce the constraint.
  5. Remove the old path later.
- Large backfills are batched and resumable.
- New required columns need a default or a completed backfill.
- Create indexes concurrently on large production tables when operationally supported.
- Renames are drop+add at the database level; plan compatibility.
- Document rollback or forward-fix.

## Queries

### Select Only What You Need

```ts
const user = await prisma.user.findUnique({
  where: { id },
  select: { id: true, email: true, name: true },
});
```

Never return `passwordHash`, tokens, or internal-only fields by default.

### Pagination

Offset pagination is fine for small, stable datasets. Prefer cursor pagination for large or changing lists:

```ts
const page = await prisma.task.findMany({
  where: { tenantId },
  take: limit + 1,
  ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
  orderBy: { createdAt: "desc" },
  select: { id: true, title: true, status: true, createdAt: true },
});
```

### Avoid N+1

```ts
// BAD: one query per task
const tasks = await prisma.task.findMany();
for (const task of tasks) task.assignee = await prisma.user.findUnique({ where: { id: task.assigneeId } });

// GOOD: include the relation
const tasks = await prisma.task.findMany({
  include: { assignee: { select: { id: true, name: true } } },
});
```

For complex aggregates, use a single grouped query or `$queryRaw` with parameters.

### Transactions

```ts
await prisma.$transaction(async (tx) => {
  const account = await tx.account.update({
    where: { id },
    data: { balance: { decrement: amount } },
  });
  if (account.balance < 0) throw new InsufficientFundsError();
  await tx.ledger.create({ data: { accountId: id, amount: -amount } });
});
```

- Keep interactive transactions short.
- Use the transaction client (`tx`) for every query inside.
- Do not perform network calls inside a transaction.
- Add a unique constraint or idempotency key for retried writes.

### Raw SQL

```ts
const rows = await prisma.$queryRaw<TaskRow[]>`
  SELECT id, title
  FROM tasks
  WHERE tenant_id = ${tenantId}::uuid
  ORDER BY created_at DESC
  LIMIT ${limit}
`;
```

- Use tagged templates. Never interpolate user input into a string.
- Prefer Prisma's query API when it can express the query.
- Validate and bound all parameters.
- Use `EXPLAIN (ANALYZE, BUFFERS)` for slow queries.

## Seeding and Local Development

- `prisma/seed.ts` is idempotent where possible.
- Use factories for test data.
- Never seed real secrets or production PII.
- Reset the local database with a documented command, not ad hoc SQL.

## Review Checklist

- [ ] Schema models match the domain.
- [ ] Foreign keys and delete behavior intentional.
- [ ] Uniqueness and check constraints cover invariants.
- [ ] Indexes support real queries.
- [ ] Migration is reversible or has a staged plan.
- [ ] No unbounded list queries.
- [ ] No N+1 patterns.
- [ ] Sensitive fields excluded from responses.
- [ ] Raw SQL is parameterized.
- [ ] Multi-write invariants use a transaction.
