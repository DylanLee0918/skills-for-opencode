---
name: Web Security
description: "OWASP-aligned security checklist for React/Vite and NestJS/Prisma apps: auth, authorization, tenancy, validation, secrets, headers, CSRF, and rate limits."
---

# Web Security

Use this skill when touching authentication, authorization, user input, secrets, or any public endpoint.

## Threat Model First

For the change, identify:

- Who can call it? Anonymous, authenticated user, admin, internal service, webhook?
- What data can they read or change?
- What is the trust boundary? Browser, API, database, third-party service?
- What happens on failure? Deny by default.
- What is the worst-case impact? Account takeover, cross-tenant data access, data loss, RCE, secret exposure.

## Authentication

- Hash passwords with Argon2id, scrypt, or bcrypt with a modern cost.
- Do not reveal whether an account exists beyond product requirements.
- Use short-lived access tokens and rotated refresh tokens.
- Verify JWT signature, algorithm, expiry, issuer, and audience. Reject `alg: none`.
- Store refresh tokens hashed and revocable.
- Session cookies: `HttpOnly`, `Secure`, `SameSite=Lax` or `Strict`, scoped path/domain.
- Logout invalidates the session or token server-side.
- Protect login, registration, reset, and verification with rate limits and bot defenses.
- Do not log credentials or tokens.

## Authorization

- Authenticate every protected route by default; make public routes explicit.
- Enforce object-level authorization for read, update, delete.
- Derive tenant identity from the authenticated principal, never from a client-supplied header/body.
- Scope every tenant-owned query.
- Check ownership before mutation, not only route access.
- Roles and permissions are server-side. UI hiding is not authorization.
- Prevent mass assignment of `role`, `tenantId`, `ownerId`, `price`, and status fields.
- Admin/internal routes are not exposed through the public router.

## Input Validation

- Validate body, query, params, headers, cookies, files, and webhooks.
- Use a schema/DTO at the boundary; reject unknown fields where supported.
- Bound strings, arrays, page sizes, and numeric ranges.
- Normalize (trim, lowercase) before persistence.
- Treat IDs, prices, roles, and statuses from the client as untrusted.
- Validate content types and file sizes.

## Injection

### SQL

- Use Prisma's query API or `Prisma.sql` tagged templates.
- Never concatenate user input into SQL.
- Allowlist sort/filter columns.

```ts
// GOOD
await prisma.$queryRaw`SELECT id FROM tasks WHERE tenant_id = ${tenantId}::uuid`;

// BAD
await prisma.$queryRawUnsafe(`SELECT id FROM tasks WHERE tenant_id = '${tenantId}'`);
```

### XSS

- React escapes text by default. Do not use `dangerouslySetInnerHTML` with untrusted content.
- Sanitize rich text with a maintained sanitizer and an allowlist.
- Set a Content Security Policy at the edge or app.
- Validate URLs before rendering them as links.

### SSRF

- Validate server-side fetch URLs.
- Allowlist schemes and hosts where possible.
- Block private, loopback, link-local, and metadata addresses.
- Do not follow arbitrary redirects.

### Path Traversal

- Resolve paths and verify they stay inside an allowed root.
- Do not use user input as a filesystem path directly.
- Store uploads outside the web root or in object storage with generated names.

## Web Hardening

- CORS: explicit origins; never `*` with credentials.
- CSRF: protect cookie-based state-changing requests with tokens or `SameSite`.
- Rate limit login, registration, reset, search, and expensive endpoints.
- Enforce request body and page-size limits.
- Set security headers: CSP, HSTS, `X-Content-Type-Options`, `Referrer-Policy`, frame ancestors.
- Return stable error codes without stack traces or SQL.
- External calls have timeouts and bounded retries.

## Secrets

- No secrets in source, fixtures, tests, logs, or client bundles.
- Vite `VITE_*` variables are public. Never put a server secret there.
- `.env` is ignored; `.env.example` has placeholders.
- Validate required env vars at startup.
- Rotate any exposed secret immediately and review the history.
- Do not print config objects that may contain secrets.

## Privacy

- Logs avoid tokens, passwords, full request bodies with PII, and sensitive IDs.
- Error reporting scrubs sensitive fields.
- Return only the fields the client needs.
- Apply retention and deletion rules where the product requires them.

## Dependencies and Supply Chain

- New dependencies need a reason and a maintained source.
- Review `yarn audit`; do not blindly run `audit fix --force`.
- Treat postinstall scripts from untrusted packages as a risk.
- Keep `yarn.lock` committed.

## Frontend-Specific

- Do not store long-lived tokens in `localStorage` when an `HttpOnly` cookie is viable.
- Do not put authorization decisions in client code.
- Clear sensitive state on logout.
- Avoid leaking secrets through source maps or error overlays in production.

## Review Checklist

- [ ] Every route authenticated unless explicitly public.
- [ ] Object-level authorization and tenant scoping.
- [ ] Input validated at the boundary.
- [ ] Parameterized SQL and safe raw queries.
- [ ] No unsafe HTML.
- [ ] No secrets in client code or logs.
- [ ] CORS/CSRF/rate limits/headers appropriate.
- [ ] File uploads and server-side fetches constrained.
- [ ] Errors do not leak internals.
- [ ] New tests cover auth failure and cross-tenant access.
