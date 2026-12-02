---
name: Deployment
description: "Deploy separate React/Vite and NestJS/Prisma/PostgreSQL apps: environments, Vercel/Render/Railway/Fly.io, Docker, Prisma migrations, CORS, health checks, rollback, and smoke tests."
---

# Deployment

Use this skill when taking the frontend or backend from local development to a shared environment, or when fixing a release process.

The frontend and backend deploy independently. Keep the REST contract and environment configuration aligned.

## Environments

| Environment | Purpose | Data |
| --- | --- | --- |
| Local | Development | Local Postgres |
| CI | Tests and build | Ephemeral database |
| Staging | Release rehearsal | Non-production data |
| Production | Real users | Real data, backups enabled |

- Use separate environment variables per environment.
- Never point staging or CI at the production database.
- Production secrets live in the platform's secret manager, not the repo.

## Frontend Deployment

Typical managed hosts: Vercel, Netlify, Cloudflare Pages.

- Build command: `yarn build`.
- Output directory: `dist` (Vite).
- Install command: `yarn install --frozen-lockfile`.
- Node version: match local/CI.
- Environment variable: `VITE_API_URL=https://api.example.com/api`.
- SPA routing: rewrite all non-asset routes to `index.html` if using React Router.
- Cache hashed assets aggressively; do not cache `index.html` for long.
- Set security headers at the host or CDN.
- Preview deployments are useful for PR review; do not give them production secrets.

## Backend Deployment

Typical hosts: Render, Railway, Fly.io, AWS ECS/App Runner, a VPS with Docker.

- Start command: `node dist/main.js`.
- Health endpoint: `/api/health` (liveness) and a readiness check that verifies the database.
- Release command: `yarn prisma migrate deploy` (run once per release, not per instance).
- Environment: `DATABASE_URL`, `FRONTEND_URL`, `JWT_*`, `REDIS_URL`, `S3_*`.
- CORS: allow the deployed frontend origin explicitly.
- Keep instances stateless; use object storage or a shared cache for state.
- Set a request timeout and graceful shutdown.

### Dockerfile (NestJS + Prisma + Yarn)

```dockerfile
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json yarn.lock ./
RUN yarn install --frozen-lockfile

FROM node:22-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN yarn prisma generate && yarn build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup -S app && adduser -S app -G app
COPY package.json yarn.lock ./
RUN yarn install --frozen-lockfile --production=true && yarn cache clean
COPY --from=build /app/dist ./dist
COPY --from=build /app/prisma ./prisma
COPY --from=build /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=build /app/node_modules/@prisma ./node_modules/@prisma
USER app
EXPOSE 3000
CMD ["node", "dist/main.js"]
```

- Do not run migrations in the container entrypoint; multiple replicas would race.
- Keep the Prisma schema and generated client in sync.
- Add a `HEALTHCHECK` or platform health check.
- Pin the Node major version.

### Dockerfile (frontend, optional)

Most frontends are better on a static host/CDN. If you containerize:

```dockerfile
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json yarn.lock ./
RUN yarn install --frozen-lockfile
COPY . .
RUN yarn build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
```

Configure SPA fallback and cache headers in `nginx.conf`.

## Database

- Use managed PostgreSQL with automated backups and point-in-time recovery where available.
- Enable connection pooling (platform pooler or PgBouncer) for serverless/many-instance deployments.
- Run migrations as a release step before the new backend starts.
- Make migrations backward compatible:
  1. Expand: add nullable/defaulted columns and indexes.
  2. Backfill in batches.
  3. Deploy code that writes both/reads new.
  4. Contract: remove the old path in a later release.
- Test restore, not just backup.
- Set retention and monitoring for disk and connections.

## Redis, Queues, and Storage

- Add Redis only when a measured cache, rate limit, or queue need exists.
- Use a managed Redis with persistence if it holds queue data.
- Use S3-compatible object storage for uploads; serve through signed URLs.
- Do not store user files on the API container's local disk.

## Release Order

For a full-stack change:

1. Backend migration (backward compatible).
2. Backend deploy.
3. Smoke test the API.
4. Frontend deploy.
5. Smoke test the user journey.
6. Verify CORS, auth, and error responses.

If the change is breaking, use a versioned endpoint or a feature flag and keep the old path until the frontend is live.

## Rollback

Prepare one of:

- Previous backend image/artifact.
- Previous frontend deployment.
- Feature flag off.
- Forward-fix migration.

Do not roll back a database migration blindly; prefer a forward fix or a compatible rollback migration. Document the procedure in the runbook.

## Smoke Tests

After deploy:

```bash
curl -f https://api.example.com/api/health
curl -f https://app.example.com/
```

Then check:

- Login.
- The primary read/write flow.
- CORS from the deployed frontend origin.
- Error shape for a known failure.
- Logs for unexpected 5xx or migration errors.

## Runbook

Document:

- Deploy command and owner.
- Migration command and order.
- Health endpoints.
- Rollback steps.
- Where logs, metrics, and alerts live.
- Who to notify on failure.
- How to rotate secrets.

## Cost

- Right-size the API and database; start small and measure.
- Use a CDN for static assets.
- Avoid idle managed services.
- Set budget alerts.
- Review egress, storage, and observability costs.

## Checklist

- [ ] Environments and secrets are separate.
- [ ] Frontend build uses `yarn build` and the right output directory.
- [ ] Backend start command and health endpoint are set.
- [ ] CORS allows the deployed frontend origin.
- [ ] Migrations run as a release step.
- [ ] Backups and restore are configured.
- [ ] Smoke tests run after deploy.
- [ ] Rollback is documented.
- [ ] Logs/metrics/alerts are available.
- [ ] No secrets in the repo or client bundle.
