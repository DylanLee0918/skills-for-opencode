---
name: Database Design
description: "Data architecture for PostgreSQL + Prisma: domain modeling, keys, normalization, tenancy, access-path indexes, lifecycle, partitioning, backups, migrations, privacy, and ERDs."
---

# Database Design

Use this skill for data architecture: a new domain, a major schema change, multi-tenancy, data lifecycle, scaling, retention, backup/DR, or a large migration.

Boundaries:

- `database-architect` — designs the data model and database strategy.
- `database-reviewer` — reviews a concrete schema, migration, index, or query.
- `prisma-postgres` — implementation patterns for Prisma/PostgreSQL.
- `architect` — system-wide architecture, including where data fits.

## Start With Access Patterns

Before choosing tables or indexes, write down:

- Entities and user journeys.
- Read paths: list, detail, search, report, export.
- Write paths: create, update, delete, bulk import.
- Expected row counts and growth.
- Peak read/write throughput.
- Latency and consistency targets.
- Tenancy and ownership.
- Retention, deletion, audit, and legal requirements.
- PII/compliance classification.
- Operational constraints: managed Postgres, team size, budget.

No access pattern, no index. No volume evidence, no partition.

## Domain Modeling

### 1. Entities and aggregates

- Name the entities in domain language.
- Group entities that change together into an aggregate.
- Decide which module owns each table.
- Define invariants: what must always be true.
- Define lifecycle: create, update, archive, delete.

### 2. Relationships

- 1:1, 1:N, M:N.
- Optional vs required.
- Ownership vs reference.
- Cascade behavior on delete/update.
- Whether a join table needs its own attributes.

### 3. ERD

Use Mermaid in the design doc:

```mermaid
erDiagram
  TENANT ||--o{ USER : has
  TENANT ||--o{ PROJECT : owns
  PROJECT ||--o{ TASK : contains
  USER ||--o{ TASK : creates
  TASK ||--o{ COMMENT : has
```

### 4. Data ownership

- One module owns writes for each table.
- Other modules read through a service/API or a deliberate read model.
- Do not let two modules write the same table without an ownership decision.
- If two services share a database, document why and who owns each table.

## Keys and Identity

| Need | Choice |
| --- | --- |
| Public, non-enumerable ID | UUID or ULID |
| Internal high-volume rows | `bigint` identity |
| Natural key | Only if stable, unique, and immutable |
| Tenant-scoped uniqueness | Composite unique including `tenant_id` |
| External ID | Unique constraint plus source metadata |

- Every table has a stable primary key.
- Avoid composite primary keys unless the domain naturally uses them.
- Use foreign keys for real relationships.
- Add unique constraints for real invariants; do not rely on read-then-write checks.
- Index foreign keys used in joins/filters.

## Normalization and Denormalization

Default to normalized data:

- Protect invariants with constraints.
- Avoid duplicated facts that drift.
- Use joins for correctness.

Denormalize only when:

- A measured read path is too slow.
- The duplicated value is immutable or has an explicit refresh strategy.
- The write path can keep the copy correct transactionally or via an outbox/job.

Document the denormalization and its synchronization rule.

## Types and Modeling Choices

- Money: `Decimal` or integer minor units, never `Float`.
- Time: `timestamptz`, with a timezone policy.
- Status: enum or constrained string, not free text.
- JSONB: genuinely schemaless data only; do not use it to avoid modeling.
- Arrays: bounded, set-like data only.
- Soft delete: only when recovery/history requires it; apply consistently.
- Audit/history: separate table when the full change log is required.
- PII: classify, minimize, encrypt where required, and set retention.

## Tenancy

| Model | Use when | Cost |
| --- | --- | --- |
| Shared schema + `tenant_id` | Small/medium SaaS | Simple; every query must be scoped |
| Schema per tenant | Strong isolation, moderate tenant count | More migrations/connections |
| Database per tenant | Strong isolation, few large tenants | Highest operational cost |

Rules:

- Every tenant-owned row has `tenant_id`.
- Every query is scoped by the authenticated tenant.
- Unique constraints include the tenant where appropriate.
- Cross-tenant/admin access is explicit, audited, and rare.
- RLS only if the team can test and operate it correctly.
- Never enforce tenancy only in the UI.

## Index Design

For each important query, capture:

```text
Query: list tasks by tenant, status, newest first
Filters: tenant_id = ?, status = ?
Sort: created_at DESC
Page: cursor (created_at, id), 25 rows
```

Then choose:

- Composite index: `(tenant_id, status, created_at, id)` when it matches.
- Equality columns first, then range/sort.
- Partial index for a common filter.
- Trigram/full-text for search.
- Unique index for invariants.
- Avoid redundant indexes that duplicate a leftmost prefix.
- Avoid indexing low-selectivity columns alone without evidence.

Use `EXPLAIN (ANALYZE, BUFFERS)` to verify. Watch for sequential scans on large tables, high rows-removed-by-filter, and disk sorts.

## Pagination

- Offset pagination for small, stable datasets.
- Cursor pagination for large or changing lists.
- Stable ordering with a unique tiebreaker.
- Bound the page size.
- Return `nextCursor`/`hasMore`.
- Avoid `COUNT(*)` on large tables unless the product needs an exact count.

## Data Lifecycle

Define per table:

- Retention period.
- Archive strategy.
- Purge job and schedule.
- Legal hold and deletion requests.
- Cascade behavior.
- Audit/history retention.
- Backup retention.

### Partitioning

Consider partitioning for:

- Large append-only tables (events, logs, audit).
- Time-series data with range queries.
- Tables where old data is archived/dropped by partition.

Do not partition a small table or a table without a clear pruning/query benefit. Partitioning complicates keys, uniqueness, migrations, and queries.

### Archival

- Move cold rows to an archive table or object storage.
- Keep the hot table small.
- Make the archive queryable if the product needs it.
- Document restore-from-archive.

## Scale Path

Use the cheapest step that solves the measured problem:

1. Query and index fixes.
2. Connection pooling.
3. Read replicas for read-heavy paths.
4. Caching for repeated reads.
5. Partitioning for large append-only tables.
6. Archival.
7. Sharding only when a single primary cannot meet the requirement.

State what must stay transactional and where eventual consistency is acceptable.

## Backups and Disaster Recovery

- Managed PostgreSQL with automated backups.
- Point-in-time recovery where available.
- Test restore, not just backup.
- Define RPO/RTO for the product.
- Document failover/replica promotion.
- Keep backups encrypted and access-controlled.
- Test restoring into a separate environment.

## Security and Privacy

- Least-privilege roles: app, migration, read-only/reporting.
- Separate credentials for migrations and runtime where possible.
- Encryption in transit and at rest.
- PII classification and minimization.
- Audit access to sensitive tables.
- No secrets in seed data or schema comments.
- Row-level security only with tested policies and a maintenance bypass.
- Column encryption only when the threat model requires it; it limits querying.

## Migration Strategy

Use expand → backfill → switch → contract:

1. Add nullable/defaulted columns, tables, and indexes.
2. Backfill in batches.
3. Deploy code that writes/reads both paths.
4. Switch reads/writes.
5. Remove the old path in a later release.

Rules:

- Never edit an applied migration.
- Review generated SQL.
- For large tables, create indexes concurrently where supported.
- Avoid long locks; batch backfills and make them resumable.
- Test on production-sized data.
- Keep a rollback or forward-fix plan.
- Run `yarn prisma validate` and `yarn prisma migrate status`.

## Observability

- Slow query log / `pg_stat_statements`.
- Connections and pool saturation.
- Locks and blocking queries.
- Table/index bloat and vacuum/analyze health.
- Replication lag.
- Disk usage and growth.
- Backup success/failure.
- Query latency by route.

## Design Document Template

```md
# Data Architecture: <name>

## Context
## Requirements and Access Patterns
## Assumptions and Open Questions
## Domain Model
## Entities and Ownership
## Relationships and Constraints
## Types and Modeling Choices
## Tenancy
## Index and Query Plan
## Data Lifecycle and Retention
## Scale Plan
## Reliability and Backups
## Security and Privacy
## Migration Plan
## Observability
## ADRs
## Risks
## Phased Delivery
## Out of Scope
```

## Review Checklist

- [ ] Access patterns are written before indexes.
- [ ] Ownership is clear per table.
- [ ] Keys and uniqueness reflect real invariants.
- [ ] Relationships and delete behavior are intentional.
- [ ] Types avoid floats for money and naive timestamps.
- [ ] Tenancy is enforced in every query.
- [ ] Indexes match real filters/sorts/joins.
- [ ] Pagination is bounded and stable.
- [ ] Retention, archive, and purge are defined.
- [ ] Partitioning/sharding has volume evidence.
- [ ] Backups and restore are tested.
- [ ] PII and access are classified.
- [ ] Migration is expand/backfill/switch/contract.
- [ ] Observability covers slow queries, locks, bloat, and disk.
- [ ] Significant decisions have ADRs.

## Anti-Patterns

- Adding indexes before knowing the queries.
- Using JSONB to avoid modeling.
- Storing money as `Float`.
- Soft delete applied inconsistently.
- Multi-tenancy enforced only in the app layer with no test.
- Partitioning a small table.
- Sharding before a single primary is measured.
- Denormalizing without a synchronization strategy.
- Editing an applied migration.
- Long locks or unbounded backfills on large tables.
- No restore drill.
- No ownership boundary between modules.

## References

- PostgreSQL documentation: <https://www.postgresql.org/docs/current/>
- PostgreSQL partitioning: <https://www.postgresql.org/docs/current/ddl-partitioning.html>
- PostgreSQL routine vacuuming: <https://www.postgresql.org/docs/current/routine-vacuuming.html>
- `pg_stat_statements`: <https://www.postgresql.org/docs/current/pgstatstatements.html>
- Prisma schema: <https://www.prisma.io/docs/orm/prisma-schema>
- Prisma migrations: <https://www.prisma.io/docs/orm/prisma-migrate>
