---
description: Produce a system design document and ADR-ready decisions for a feature, scaling problem, or architecture change
agent: architect
---

Design the following system or change:

$ARGUMENTS

Load `@system-design` and `@architecture-decision-records`.

This is a design task. Do not edit files.

1. State the problem, users, core journeys, and out-of-scope items.
2. Make the requirements explicit: scale, latency, availability, consistency, security, operability, and cost. Mark unknowns as assumptions.
3. Inspect the relevant frontend and backend repos when available: boundaries, API contract, data model, auth, jobs, deployment, and existing ADRs.
4. Compare at least two viable architecture options, including the smallest option.
5. Recommend the simplest option that meets the requirements. Prefer a modular monolith over services unless the requirements justify otherwise.
6. Define components, data ownership, tenancy, API/async contracts, scaling path, failure modes, observability, security, deployment, rollout, and cost.
7. List the decisions that need an ADR.
8. Break the delivery into small phases, starting with the smallest useful slice.

Output the design document using the template in `@system-design`. Include a Mermaid context diagram, a failure-mode table, and explicit trade-offs. If the current architecture is sufficient, say so and recommend the smallest change.
