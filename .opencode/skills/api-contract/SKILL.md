---
name: API Contract
description: REST resource design, status codes, error envelopes, pagination, idempotency, versioning, and shared TypeScript contracts for NestJS APIs.
---

# API Contract Design

Use this skill when adding or changing an HTTP API, especially when the frontend and backend must agree.

## Resource Design

- Model resources as nouns: `/tasks`, `/tasks/:id`, `/tasks/:id/comments`.
- Use HTTP methods for behavior: `GET` read, `POST` create, `PATCH` partial update, `PUT` replace, `DELETE` remove.
- Keep actions rare and explicit when they are not CRUD: `POST /tasks/:id/complete`.
- Nest resources under their owner when the ownership is part of the URL: `/projects/:projectId/tasks`.
- Use kebab-case paths and plural resource names.
- Do not put verbs in CRUD paths (`/getTasks`).
- Filter, sort, and paginate with query parameters, not new endpoints.

## Status Codes

| Code | Use |
| --- | --- |
| 200 | Successful read or update |
| 201 | Resource created; include `Location` when useful |
| 204 | Successful delete or action with no body |
| 400 | Malformed request or validation failure |
| 401 | Missing or invalid authentication |
| 403 | Authenticated but not allowed |
| 404 | Resource absent or not visible to this principal |
| 409 | Conflict with current state (duplicate, stale write) |
| 422 | Semantically invalid but well-formed request |
| 429 | Rate limited |
| 500 | Unexpected server failure |

Do not return 200 with `{ success: false }` for failures. Do not leak whether a resource exists to unauthorized callers unless the product requires it.

## Response Envelope

Use the project's existing envelope. If there is none, agree on one before adding endpoints.

Success:

```json
{
  "data": { "id": "..." },
  "meta": { "requestId": "..." }
}
```

List:

```json
{
  "data": [],
  "meta": {
    "requestId": "...",
    "nextCursor": "...",
    "hasMore": true
  }
}
```

Error:

```json
{
  "error": {
    "code": "TASK_NOT_FOUND",
    "message": "Task not found",
    "details": []
  },
  "meta": { "requestId": "..." }
}
```

- `code` is stable and machine-readable.
- `message` is safe for users.
- `details` carries field errors or safe context, never stack traces or SQL.
- `requestId` supports support/debugging.

## Pagination

Choose one strategy and use it consistently.

**Cursor** (preferred for large or changing lists):

```text
GET /tasks?limit=25&cursor=eyJpZCI6...
```

- Stable ordering with a unique tiebreaker (`createdAt`, `id`).
- Opaque cursor.
- Return `nextCursor` and `hasMore`.

**Offset** (small, stable datasets):

```text
GET /tasks?page=2&pageSize=25
```

- Bound `pageSize`.
- Return `page`, `pageSize`, `total` only when the count is affordable.

Never return an unbounded list on a user-facing endpoint.

## Filtering and Sorting

- Whitelist filter fields; reject unknown filters.
- Whitelist sort fields and directions.
- Use explicit parameter names (`status`, `assigneeId`, `createdAfter`).
- Do not accept raw SQL, column names, or JSON query objects from the client.
- Document defaults and limits.

## Idempotency

- `PUT` and `DELETE` should be idempotent.
- `POST` retries need an `Idempotency-Key` or a natural unique constraint.
- Return the same result for a repeated idempotent request.
- Do not create duplicate records on retry.

## Concurrency

- Use optimistic concurrency (`version` or `updatedAt` precondition) for editable resources.
- Return 409 when the client writes a stale version.
- Do not silently overwrite another user's change.

## Versioning and Compatibility

- Prefer additive changes: new optional fields, new endpoints, new enum values handled by clients.
- Removing or renaming a field is a breaking change.
- Changing a type or meaning is a breaking change.
- Use `/v1` or a header strategy only when the project already does; do not add versioning ceremony to an internal API without need.
- Document deprecations and a removal date.

## Separate Frontend and Backend Repositories

The frontend and backend are separate projects. There may be no shared package.

- Base URL: the frontend reads `VITE_API_URL` (or its existing env name); the backend exposes a stable prefix such as `/api`.
- CORS: allow the frontend origin explicitly (`FRONTEND_URL` on the backend). Never use `*` with credentials.
- Prefer generating frontend types from the backend's OpenAPI document when both repos can support it.
- If you cannot generate types, keep `docs/api-contract.md` in the backend repo as the source of truth and copy only the needed client types into the frontend. Note the source and date in the frontend.
- Do not pretend a type is shared when it is duplicated. When the contract changes, update both sides in the same change set.
- Keep DTOs (transport) separate from domain models and Prisma models.
- Validate at the server boundary even when the client is typed.

## Shared Types Across Repos

- **Preferred:** generate client types from OpenAPI, or use a published contract package both repos can install.
- **Acceptable:** a small `docs/api-contract.md` plus hand-copied frontend types, with a checklist to update both sides.
- **Avoid:** importing across sibling folders with relative paths, or assuming a monorepo `packages/shared` that does not exist.

Type changes are contract changes. Treat them like API changes, not refactors.

## OpenAPI

- Update the spec with the endpoint.
- Include request/response schemas, auth, error responses, and examples.
- Keep examples free of real secrets and PII.
- Treat the spec as part of the definition of done when it exists.

## Security Contract

- Authentication is required unless the route is explicitly public.
- Authorization is enforced server-side per object, not only per route.
- Tenant identity comes from the authenticated principal.
- Validate and bound all input.
- Rate-limit abuse-prone endpoints.
- CORS is explicit.
- Error responses do not reveal internals.

## Review Checklist

- [ ] Resource and method names are consistent.
- [ ] Status codes are correct.
- [ ] Envelope and error codes match the project.
- [ ] Pagination is bounded and stable.
- [ ] Filters and sorts are allowlisted.
- [ ] Writes are idempotent where retries are expected.
- [ ] Breaking changes have a plan.
- [ ] Shared types or OpenAPI updated.
- [ ] Auth and object-level authorization covered by tests.
