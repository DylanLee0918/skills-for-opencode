---
name: Architecture Decision Records
description: "Capture significant architecture decisions with ADRs: when to write one, file naming, status lifecycle, template, review process, and examples."
---

# Architecture Decision Records

Use this skill when a design introduces a significant, hard-to-reverse decision. ADRs explain **why** the system is shaped the way it is.

## What Qualifies as an ADR

Write an ADR when the decision:

- Changes a system boundary, data ownership, or integration style.
- Chooses a framework, database, queue, cache, auth model, or hosting model.
- Accepts a meaningful trade-off that future engineers will question.
- Is expensive or risky to reverse.
- Affects multiple teams or repositories.
- Deviates from the existing convention.

Do not write an ADR for:

- Routine implementation details.
- Reversible local choices.
- Style preferences already covered by lint/format rules.
- A decision that is still too vague to state.

## Where to Store Them

Use a project-level folder:

```text
docs/
  adr/
    0001-use-modular-monolith.md
    0002-rest-contract-between-frontend-and-backend.md
    0003-zustand-for-small-apps.md
    README.md
```

- One file per decision.
- Number sequentially.
- Keep the filename short and kebab-case.
- Add a `docs/adr/README.md` index when there are more than a few.
- For a two-repo system, keep ADRs in the backend repo unless the decision is frontend-specific; link across repos in the PR/design doc.

## Status Lifecycle

| Status | Meaning |
| --- | --- |
| Proposed | Under discussion; not yet binding |
| Accepted | Current decision |
| Superseded | Replaced by a later ADR; link the replacement |
| Deprecated | Still present but should not be used for new work |
| Rejected | Considered and not adopted; keep the reasoning |

Accepted ADRs are historical records. Do not rewrite the decision later. Supersede it with a new ADR and link both.

## Template

```md
# ADR-0001: <short decision title>

- **Status:** Proposed | Accepted | Superseded | Deprecated | Rejected
- **Date:** YYYY-MM-DD
- **Owners:** <names or team>
- **Supersedes:** <ADR link, if any>
- **Superseded by:** <ADR link, if any>

## Context

What problem are we solving? What forces are at play: requirements, constraints, scale, team, cost, compliance?

## Decision

What are we doing? State it in one or two sentences, then add the specifics.

## Options Considered

| Option | Pros | Cons |
| --- | --- | --- |
| A | | |
| B | | |

## Consequences

### Positive
### Negative
### Neutral

## Follow-up Actions

- [ ] Migration or rollout step.
- [ ] Documentation update.
- [ ] Observability or alert.
- [ ] Cleanup or revisit date.

## References

- Design doc, PR, issue, benchmark, or external source.
```

## Writing Rules

- Lead with the decision, not the history.
- Record the alternatives and why they lost.
- Separate facts from assumptions.
- State the consequences honestly, including the costs.
- Keep it short; one to two pages is usually enough.
- Use concrete terms from the system, not generic architecture language.
- Do not hide uncertainty; add an open question or a revisit trigger.
- Link the design doc, PR, issue, or benchmark that supports the decision.

## Review Process

1. Draft the ADR as `Proposed` while the design is under review.
2. Review it with the people who own the affected systems.
3. Change to `Accepted` when the decision is made.
4. Link it from the design doc and the relevant PR.
5. When it changes, create a new ADR and mark the old one `Superseded`.
6. Revisit on a stated trigger: scale threshold, incident, cost change, or a fixed date.

## Examples for This Stack

| Decision | Typical ADR |
| --- | --- |
| Modular monolith vs services | `0001-use-modular-monolith.md` |
| REST vs GraphQL | `0002-use-rest-contract.md` |
| Zustand vs Redux/Saga | `0003-state-management-choice.md` |
| Shared schema vs schema-per-tenant | `0004-multi-tenancy-model.md` |
| Session cookies vs JWT | `0005-authentication-strategy.md` |
| Redis caching | `0006-cache-strategy.md` |
| BullMQ for background jobs | `0007-background-job-runner.md` |
| Object storage for uploads | `0008-file-storage.md` |
| Deployment topology | `0009-deployment-topology.md` |

## ADR vs Design Doc vs RFC

| Artifact | Purpose | Lifetime |
| --- | --- | --- |
| Design doc | How a specific system/feature will be built | One initiative |
| ADR | A single decision and its consequences | Permanent |
| RFC | A proposal for feedback before a decision | Until resolved |

A design doc can produce several ADRs. An ADR should not contain the whole design document.

## Checklist

- [ ] The decision is significant and hard to reverse.
- [ ] Context states the forces and constraints.
- [ ] At least two options are compared.
- [ ] The decision is explicit.
- [ ] Positive and negative consequences are listed.
- [ ] Status, date, and owners are set.
- [ ] Links to design/PR/issue are included.
- [ ] Superseded ADRs are linked, not rewritten.
- [ ] The ADR is stored in `docs/adr/` with a sequential filename.
