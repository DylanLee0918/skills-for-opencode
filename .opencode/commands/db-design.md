---
description: Design a data model and database architecture for a new domain, tenancy change, scaling problem, or migration
agent: database-architect
---

Design the data architecture for:

$ARGUMENTS

Load `@database-design` and `@architecture-decision-records`.

1. Write down the functional requirements, access patterns, row growth, throughput, consistency, tenancy, retention, and privacy constraints.
2. Inspect the existing Prisma schema, migrations, queries, indexes, tenancy checks, and deployment constraints.
3. Model the entities, aggregates, relationships, ownership, invariants, and lifecycle.
4. Choose keys, types, normalization/denormalization, and tenancy strategy.
5. Design indexes from the actual queries, including pagination and sorting.
6. Plan retention, archival, partitioning, and purge only where the data justifies it.
7. Plan backups/restore, scale path, security, privacy, and observability.
8. Define the migration path using expand → backfill → switch → contract.
9. List the decisions that need an ADR.

Produce the document using the template in `@database-design`, including a Mermaid ERD, access-pattern/index table, tenancy decision, migration plan, and risks. Do not edit files. If this is a review of an existing schema/diff, recommend `database-reviewer` instead.
