---
name: System Design
description: "Architecture workflow for React/Vite + NestJS/Prisma/PostgreSQL systems: requirements, boundaries, data, API, async, scaling, reliability, observability, security, deployment, and cost."
---

# System Design

Use this skill for high-level design: a new product, a major feature, a scaling problem, a new integration, or a cross-cutting architectural decision.

For implementation planning only, use the `planner` agent. For a database-only review, use `database-reviewer`. For security-only review, use `security-reviewer`.

## Default Architecture for This Stack

Unless the requirements say otherwise:

- **Separate frontend and backend repositories.**
- **Modular monolith first** for the NestJS API. Split services only for proven scaling, ownership, or failure-isolation needs.
- **REST contract** between React/Vite and NestJS, with OpenAPI or `docs/api-contract.md`.
- **PostgreSQL** as the source of truth.
- **Redis** only when a measured cache, rate limit, or queue need exists.
- **BullMQ** (or the project's existing job runner) for background work.
- **S3-compatible object storage** for user files; signed URLs for access.
- **Stateless API instances** behind a reverse proxy/CDN.
- **Structured logs, metrics, traces, health checks, and alerts** from day one.
- **ADRs** for significant decisions.

Do not introduce microservices, Kafka, Kubernetes, event sourcing, or a cache just because they are common. Each must earn its place.

## Design Workflow

### 1. Frame the problem

Write one paragraph:

- Who is the user?
- What outcome must the system produce?
- What is the current behavior?
- What is explicitly out of scope?

### 2. Requirements

#### Functional

List the core journeys and the data they read/write. Separate must-have from nice-to-have.

#### Non-functional

| Attribute | Question | Target |
| --- | --- | --- |
| Scale | Users, requests/second, records, growth | |
| Latency | p50/p95/p99 for critical paths | |
| Availability | Uptime target | |
| Consistency | Strong or eventual? Where? | |
| Durability | What cannot be lost? | |
| Security | Auth, tenancy, PII, compliance | |
| Operability | Who runs it? On-call? | |
| Cost | Monthly budget or cost ceiling | |

Use “unknown” rather than inventing a number. Mark assumptions.

### 3. Constraints

- Team size and skills.
- Delivery timeline.
- Existing stack and architecture.
- Deployment environment.
- Budget.
- Regulatory or data-residency constraints.
- Third-party APIs and their limits.

### 4. Context and boundaries

Draw the system context and containers:

```mermaid
flowchart LR
  User[User] --> Web[React/Vite]
  Web -->|REST| API[NestJS]
  API --> DB[(PostgreSQL)]
  API --> Cache[(Redis)]
  API --> Worker[Worker]
  Worker --> Queue[(Queue)]
  API --> Storage[(Object storage)]
```

Define:

- Which component owns which data.
- Which calls are synchronous and which are asynchronous.
- Where the trust boundaries are.
- What is inside the system versus an external dependency.

### 5. Choose the architecture style

Compare at least two options.

| Option | Use when | Avoid when |
| --- | --- | --- |
| Modular monolith | One team, one deployable, clear modules | Independent scaling or ownership is proven necessary |
| Monolith + worker | Slow jobs, bursts, retries, scheduled work | Work is tiny and synchronous |
| Service extraction | A module has distinct scaling, failure, compliance, or ownership needs | The boundary is still changing |
| Serverless | Spiky, low-volume, event-driven endpoints | Long-running work, cold-start-sensitive APIs, complex local dev |
| Event-driven | Multiple consumers, decoupling, async workflows | A simple request/response is enough |

Always state why the rejected option is worse for this context.

### 6. Data design

- Pick a source of truth per entity.
- Define ownership and tenancy.
- Define keys, relationships, constraints, and indexes.
- Decide what is transactional.
- Plan migrations and backfills.
- Plan backups, retention, and restore drills.
- Decide whether to use a shared schema with `tenant_id`, schema-per-tenant, or database-per-tenant. Shared schema is the default for a small SaaS; use Postgres RLS only if the team can operate it correctly.

For multi-tenancy:

- Every tenant-owned row carries `tenant_id`.
- Every query is scoped by the authenticated tenant.
- Unique constraints include the tenant where appropriate.
- Admin/cross-tenant access is explicit, audited, and rare.
- Test cross-tenant access as a first-class case.

### 7. API and async design

- Model resources, not RPC calls.
- Define request/response DTOs, status codes, error envelope, pagination, filtering, and idempotency.
- Decide authentication and object-level authorization.
- Bound payloads, page sizes, and timeouts.
- Decide sync vs async per workflow.

Use async when:

- Work is slow or bursty.
- It can be retried safely.
- The user does not need the result immediately.
- Multiple consumers need the event.

Async requirements:

- Idempotency key or natural unique constraint.
- Retry policy with exponential backoff and jitter.
- Dead-letter queue and replay procedure.
- Ordering expectations, if any.
- Transactional outbox when a database write and event publication must not diverge.
- Visibility: job status, progress, and failure reason.

### 8. Scaling path

Apply the cheapest step that addresses the measured bottleneck:

1. Fix queries and indexes.
2. Add caching for repeated reads.
3. Add connection pooling.
4. Add read replicas for read-heavy paths.
5. Move slow work to a worker/queue.
6. Scale stateless API instances horizontally.
7. Partition or archive large tables.
8. Extract a service only when justified.

State what is measured, what the expected improvement is, and how it will be verified.

### 9. Caching

- Cache only after measuring a repeated, expensive read.
- Use cache-aside by default: read cache, miss → database → populate.
- Include tenant and permission scope in the key.
- Set TTLs and an invalidation strategy on writes.
- Never cache secrets or unencrypted PII without a retention policy.
- Avoid caching authorization decisions unless invalidation is airtight.
- Define behavior when the cache is unavailable (usually: fall back to the database).

### 10. Reliability

Define:

- Failure modes and blast radius.
- Timeouts on every external call.
- Retries with jitter for transient failures only.
- Circuit breakers or graceful degradation for unhealthy dependencies.
- Queue backpressure and dead-letter handling.
- Backup/restore and disaster recovery.
- SLOs and error budgets where warranted.
- What the user sees during an outage.

### 11. Observability

- Structured logs with request ID, tenant ID, route, status, and latency.
- Metrics: request rate, error rate, p95/p99 latency, saturation, queue depth, DB connections, cache hit rate.
- Traces across frontend → API → database → external services where useful.
- Health and readiness endpoints.
- Alerts with an owner and a runbook.
- Dashboards for “is it healthy?” and “where is it slow?”.

### 12. Security architecture

- Authentication: session cookies or short-lived access tokens + rotated refresh tokens.
- Authorization: role and object-level checks server-side.
- Tenant isolation: derived from the authenticated principal, never from a request body.
- Secrets: environment or secret manager, never source.
- Input validation at the boundary; output encoding in the UI.
- Rate limits on login, registration, reset, search, and expensive endpoints.
- CORS allowlist, CSRF protection for cookie auth, security headers.
- PII minimization, retention, and audit logging.
- Threat model the new trust boundaries.

### 13. Deployment and rollout

- Environments: local, test/CI, staging, production.
- CI gates: lint, tests, build, migrations, smoke tests, security checks.
- Containers or a managed runtime; reverse proxy/CDN in front.
- Backward-compatible migrations: expand → migrate data → switch code → contract.
- Feature flags, canary or blue-green, and rollback.
- Runbook for deploy failure, migration failure, and dependency outage.

### 14. Cost

Estimate the main drivers:

- Compute/instances.
- Managed PostgreSQL (CPU, storage, backups).
- Redis/cache.
- Object storage and egress.
- Queue/worker.
- Observability.
- Third-party APIs.

Prefer the option with the lowest total operational and cognitive cost that meets the requirements.

## Capacity Estimation Example

Keep it simple and explicit:

```text
Users: 10,000 DAU
Requests: 10,000 users × 20 requests/day ≈ 200,000/day ≈ 2.3 req/s average
Peak: 10× average ≈ 23 req/s
API: 2 instances at 50 req/s each is enough with headroom
DB: 1 primary + 1 read replica for reporting
Storage: 10,000 users × 5 MB ≈ 50 GB, plus growth
Queue: only if exports/emails/reports exceed a few seconds
```

Adjust with real numbers when available. Do not pretend precision you do not have.

## Design Document Template

```md
# Design: <name>

## Status
Proposed

## Context
## Requirements
### Functional
### Non-functional
## Assumptions and Open Questions
## Options Considered
## Recommendation
## System Context
## Components and Data Ownership
## Data Design
## API and Async Design
## Scaling Plan
## Reliability and Failure Modes
## Observability
## Security and Privacy
## Deployment and Rollout
## Cost
## ADRs
## Risks
## Phased Delivery
## Out of Scope
```

Use the `architecture-decision-records` skill for decisions that should be recorded permanently.

## Review Checklist

- [ ] Requirements and quality attributes are explicit.
- [ ] At least two options were compared.
- [ ] The simplest viable option is recommended.
- [ ] Component boundaries and data ownership are clear.
- [ ] Tenancy and authorization are enforced server-side.
- [ ] The API contract covers errors, pagination, and idempotency.
- [ ] Async work has retries, idempotency, and dead-letter handling.
- [ ] Scaling steps are ordered by cost and tied to measurements.
- [ ] Failure modes and user-visible behavior are defined.
- [ ] Observability, health checks, and alerts are designed.
- [ ] Migrations, backups, and rollback are planned.
- [ ] Security, privacy, and cost are addressed.
- [ ] Significant decisions have ADRs.
- [ ] The first delivery slice is small and useful.

## Anti-Patterns

- Microservices for a small team with one deployable.
- A cache before a query plan.
- A queue without idempotency or a dead-letter path.
- Sharing a database between services without an ownership decision.
- Designing for 100× scale before product-market fit.
- “We’ll add observability later.”
- A design that ignores the team’s operational capacity.
- Treating a REST contract as an implementation detail.
- Multi-tenancy enforced only in the UI.
- A design document with no rejected options.
