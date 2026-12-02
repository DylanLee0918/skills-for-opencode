---
name: Environment Configuration
description: "Typed, validated environment configuration for Vite and NestJS: VITE_* rules, Zod/Joi schemas, fail-fast startup, .env.example, CORS/API URL alignment, and CI/deploy secrets."
---

# Environment Configuration

Use this skill when adding configuration, a new service integration, a deployment environment, or fixing “works locally, fails in CI/production” issues.

## Rules

- **Vite only exposes `VITE_*` variables to the client.** Everything else is server-only.
- **Never put a secret in a `VITE_*` variable.**
- Validate required variables at startup and fail fast.
- Commit `.env.example` with placeholders, never `.env`.
- Keep the API URL and CORS origin aligned.
- Use the platform secret manager for production secrets.
- Use Yarn to add any validation dependency.

## Frontend (Vite)

### Variables

```bash
# .env.example
VITE_API_URL=http://localhost:3000/api
VITE_APP_ENV=development
VITE_SENTRY_DSN=
```

Use `.env.local` for local overrides; it is ignored.

### Typed validation

```bash
yarn add zod
```

```ts
// src/config/env.ts
import { z } from "zod";

const EnvSchema = z.object({
  VITE_API_URL: z.string().url(),
  VITE_APP_ENV: z
    .enum(["development", "staging", "production"])
    .default("development"),
  VITE_SENTRY_DSN: z.string().url().optional(),
});

export const env = EnvSchema.parse(import.meta.env);
```

- Import `env` instead of reading `import.meta.env` throughout the app.
- The schema fails the build/startup if a required value is missing.
- Do not include a trailing slash in `VITE_API_URL` unless the API client expects it.
- `import.meta.env.DEV`, `PROD`, and `MODE` are built-in.

### Usage

```ts
import { env } from "@src/config/env";

const response = await fetch(`${env.VITE_API_URL}/tasks`);
```

### Build-time values

Vite inlines `VITE_*` at build time. If the same artifact is promoted across environments, the API URL cannot change without a rebuild. Either:

- Build per environment, or
- Load runtime configuration from a small `/config.json` fetched at startup.

For most small apps, build per environment is fine. Document the choice.

## Backend (NestJS)

### Variables

```bash
# .env.example
NODE_ENV=development
PORT=3000
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/app
FRONTEND_URL=http://localhost:5173
JWT_ACCESS_SECRET=replace-with-at-least-32-random-characters
JWT_REFRESH_SECRET=replace-with-at-least-32-random-characters
REDIS_URL=
S3_BUCKET=
S3_REGION=
S3_ACCESS_KEY_ID=
S3_SECRET_ACCESS_KEY=
```

### Validation

Use Zod or Joi. Example with Zod:

```bash
yarn add zod
```

```ts
// src/config/env.validation.ts
import { z } from "zod";

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "staging", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().url(),
  FRONTEND_URL: z.string().url(),
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  REDIS_URL: z.string().url().optional(),
  S3_BUCKET: z.string().optional(),
});

export type Env = z.infer<typeof EnvSchema>;

export function validateEnv(config: Record<string, unknown>): Env {
  const result = EnvSchema.safeParse(config);
  if (!result.success) {
    console.error("Invalid environment configuration", result.error.flatten().fieldErrors);
    throw new Error("Invalid environment configuration");
  }
  return result.data;
}
```

```ts
// app.module.ts
ConfigModule.forRoot({
  isGlobal: true,
  validate: validateEnv,
  load: [appConfig, jwtConfig],
});
```

- Access values through `ConfigService` or `registerAs`, not scattered `process.env`.
- Fail at startup, not at the first request.
- Never log the full config object; it may contain secrets.

### Typed config

```ts
// src/config/app.config.ts
import { registerAs } from "@nestjs/config";

export default registerAs("app", () => ({
  port: parseInt(process.env.PORT ?? "3000", 10),
  nodeEnv: process.env.NODE_ENV ?? "development",
  frontendUrl: process.env.FRONTEND_URL ?? "http://localhost:5173",
}));
```

Use it for CORS:

```ts
app.enableCors({
  origin: config.get<string>("app.frontendUrl")?.split(",") ?? [],
  credentials: true,
});
```

## Environment Matrix

| Variable | Local | CI | Staging | Production |
| --- | --- | --- | --- | --- |
| `DATABASE_URL` | local Postgres | ephemeral | staging DB | production DB |
| `FRONTEND_URL` | `http://localhost:5173` | — | staging frontend | production frontend |
| `VITE_API_URL` | local API | — | staging API | production API |
| JWT secrets | local dev values | test values | staging secrets | production secrets |
| `REDIS_URL` | optional | optional | if used | if used |
| S3 keys | optional | — | staging bucket | production bucket |

Use different secrets per environment. Never reuse production secrets in staging or CI.

## CI and Deployment

- Store secrets in GitHub Environments or the host's secret manager.
- Store public config (API URL, app env) in variables where supported.
- Keep the test database ephemeral.
- Pass `VITE_*` at build time; pass backend secrets at runtime.
- Do not print env values in CI logs.
- Rotate secrets after exposure and update the deployment.

## Common Mistakes

- Reading `process.env` in the frontend; Vite will not expose it.
- Putting `DATABASE_URL` or a JWT secret in a `VITE_*` variable.
- Forgetting `VITE_` on a frontend variable and wondering why it is `undefined`.
- A trailing slash mismatch between `VITE_API_URL` and the API prefix.
- CORS origin does not match the deployed frontend URL.
- Committing `.env`.
- Validating only in production, after deployment.
- Missing env in CI causing a build to “pass” with empty values.
- Building once and promoting an artifact whose API URL is baked in.
- Logging the whole config object.

## Checklist

- [ ] Required variables are documented in `.env.example`.
- [ ] Frontend validates `VITE_*` at startup.
- [ ] Backend validates env at startup with a schema.
- [ ] Secrets are server-only and stored in a secret manager.
- [ ] API URL and CORS origin match per environment.
- [ ] CI uses ephemeral/test values; production uses production secrets.
- [ ] No `.env` is committed.
- [ ] Config is accessed through a typed module/service.
- [ ] Build-time vs runtime configuration is documented.
- [ ] Missing env fails fast, not at the first request.
