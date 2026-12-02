---
name: Authentication and Authorization
description: "Implement auth for NestJS/Prisma + React/Vite: sessions vs JWT, refresh rotation, cookies, guards, RBAC, tenant isolation, password reset, rate limits, and tests."
---

# Authentication and Authorization

Use this skill when adding login, registration, sessions, roles, permissions, or tenant isolation.

Authentication answers **who** the caller is. Authorization answers **what** they may do. Do both server-side.

## Choose the Model

| Model | Use when | Notes |
| --- | --- | --- |
| HttpOnly cookie session | Same-site or a reverse proxy; browser app | Simplest for most apps; CSRF protection required |
| Short access token + refresh cookie | Separate API origin or mobile clients | Access token in memory; refresh token in HttpOnly cookie |
| Bearer token in `localStorage` | Avoid for browsers | XSS can steal it; not recommended |

Default for a separate React/Vite + NestJS setup:

- Same site or a shared parent domain: **HttpOnly session cookie**.
- Different sites: **short-lived access token in memory + refresh token in an HttpOnly cookie**, with CSRF protection.
- Never store long-lived tokens in `localStorage`.

Pick one model. Do not mix session and JWT flows for the same login.

## Data Model

Minimum:

```prisma
model User {
  id           String   @id @default(uuid()) @db.Uuid
  email        String   @unique
  passwordHash String   @map("password_hash")
  role         Role     @default(USER)
  tenantId     String?  @map("tenant_id") @db.Uuid
  createdAt    DateTime @default(now()) @map("created_at")
  updatedAt    DateTime @updatedAt @map("updated_at")
  sessions     Session[]
}

model Session {
  id               String   @id @default(uuid()) @db.Uuid
  userId           String   @map("user_id") @db.Uuid
  refreshTokenHash String   @map("refresh_token_hash")
  expiresAt        DateTime @map("expires_at")
  revokedAt        DateTime? @map("revoked_at")
  createdAt        DateTime @default(now()) @map("created_at")
  user             User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([expiresAt])
}
```

Rules:

- Hash refresh tokens before storing them.
- Store expiry and revocation.
- Delete expired sessions on a schedule.
- Add a unique constraint for email per tenant if email uniqueness is tenant-scoped.

## Password Handling

- Hash with Argon2id, scrypt, or bcrypt with a modern cost.
- Never store or log plaintext passwords.
- Do not reveal whether an email exists on login/reset beyond product requirements.
- Enforce a minimum length; do not impose arbitrary composition rules.
- Rate-limit login, registration, reset, and verification.
- Rotate the session on login to prevent fixation.

```ts
import argon2 from "argon2";

const passwordHash = await argon2.hash(password);
const valid = await argon2.verify(user.passwordHash, password);
```

## NestJS Structure

Choose the library stack first:

```bash
# Access token + refresh cookie
yarn add @nestjs/jwt argon2 cookie-parser @nestjs/throttler

# Or Passport-based JWT/session strategies
yarn add @nestjs/passport passport passport-jwt argon2 cookie-parser @nestjs/throttler
```

Ask before adding a dependency if it is not already present.

```text
src/modules/auth/
  auth.module.ts
  auth.controller.ts
  auth.service.ts
  dto/
    register.dto.ts
    login.dto.ts
    refresh.dto.ts
  guards/
    jwt-auth.guard.ts
    roles.guard.ts
  decorators/
    current-user.decorator.ts
    roles.decorator.ts
  strategies/
    jwt.strategy.ts
```

### Controller

```ts
@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post("register")
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Post("login")
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    return this.auth.login(dto, res);
  }

  @Post("refresh")
  refresh(@Req() req: Request) {
    return this.auth.refresh(req);
  }

  @Post("logout")
  logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return this.auth.logout(req, res);
  }

  @Get("me")
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: AuthUser) {
    return user;
  }
}
```

- `@CurrentUser()` returns a typed principal.
- Do not pass the raw request into business services.
- Keep token/cookie handling in the auth service, not scattered in controllers.

### Cookie Options

```ts
res.cookie("refresh_token", token, {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax", // "none" + Secure for cross-site
  path: "/auth",
  maxAge: 1000 * 60 * 60 * 24 * 7,
});
```

The example above is the access-token + refresh-cookie model. If you choose opaque cookie sessions instead, store a session ID in the cookie, look it up server-side, and drop the access/refresh split.

- `HttpOnly` prevents JavaScript access.
- `Secure` in production.
- `SameSite=Lax` is a good default; `SameSite=None; Secure` for cross-site, with CSRF protection.
- Clear the cookie on logout with the same path/domain.

### JWT Refresh Rotation

- Access token: short lifetime (5-15 minutes), memory only on the client.
- Refresh token: long lifetime, HttpOnly cookie, hashed in the database.
- On refresh: verify, rotate the token, revoke the old one, set a new cookie.
- Reuse detection: if an old refresh token is used, revoke the session family and force login.
- Logout revokes the session.

### Guards

```ts
@Injectable()
export class JwtAuthGuard extends AuthGuard("jwt") {}
```

```ts
@Roles("admin")
@UseGuards(JwtAuthGuard, RolesGuard)
@Get("admin")
adminOnly() {
  return { ok: true };
}
```

- Authentication guard on protected routes by default.
- Coarse role checks in guards.
- Object-level authorization in services.

### Object-Level Authorization

Do not rely on route access alone:

```ts
const result = await this.prisma.task.updateMany({
  where: { id, tenantId: user.tenantId },
  data,
});
if (result.count === 0) throw new NotFoundError("TASK_NOT_FOUND");
```

- Scope every tenant-owned query by the authenticated tenant.
- Derive the tenant from the principal, never from the body or a header.
- Check ownership before update/delete.
- Test cross-tenant access explicitly.

## Frontend Integration

- Keep the authenticated user in a small store/context; do not store tokens there.
- Send cookies with `credentials: "include"` or attach the access token from memory.
- Handle 401 by attempting one refresh, then redirect to login.
- Use a single-flight refresh promise so parallel requests do not rotate the token multiple times.
- Clear user state and call logout on the server.
- Route guards are UX only; the server enforces authorization.
- Do not put role checks in the bundle as a security control.
- Show loading, unauthenticated, forbidden, and error states.

```ts
// api client
const response = await fetch(`${import.meta.env.VITE_API_URL}/tasks`, {
  credentials: "include",
});
```

For cross-site cookies, configure CORS with `credentials: true` and an explicit origin; add CSRF protection.

## Password Reset and Email Verification

- Generate a random, single-use token; store only its hash.
- Set a short expiry (for example 30-60 minutes).
- Invalidate the token after use.
- Do not reveal whether an email exists.
- Rate-limit the request endpoint.
- Send the link through the email provider; never log the token.

## Rate Limits and Abuse

- Login, registration, password reset, and verification: strict per-IP and per-account limits.
- Consider lockout/backoff after repeated failures.
- Use CAPTCHA or bot protection only when abuse is observed.
- Rate-limit token refresh.
- Do not leak whether an account is locked.

## MFA

Add MFA only when the product requires it. Use TOTP or WebAuthn, store recovery codes hashed, and provide a reset path. Do not build custom crypto.

## Testing

Cover:

- Register, login, logout.
- Invalid password and unknown user.
- Expired/invalid access token.
- Refresh rotation and reuse detection.
- Revoked session.
- 401 unauthenticated, 403 forbidden.
- Cross-tenant read/update/delete.
- Rate limit on login.
- Password reset token single use and expiry.
- Cookie flags in production.

## Checklist

- [ ] One auth model chosen (session or JWT + refresh).
- [ ] Passwords hashed with a modern algorithm.
- [ ] Tokens are HttpOnly/Secure or memory-only, never localStorage.
- [ ] Refresh tokens are hashed, rotated, and revocable.
- [ ] Logout invalidates the session.
- [ ] Guards protect routes by default.
- [ ] Object-level authorization and tenant scoping are enforced.
- [ ] CORS/CSRF/cookies are configured for the deployment.
- [ ] Login/reset endpoints are rate-limited.
- [ ] Errors do not reveal account existence or internals.
- [ ] Auth flows and cross-tenant cases have tests.
- [ ] Secrets are configured through env, not source.
