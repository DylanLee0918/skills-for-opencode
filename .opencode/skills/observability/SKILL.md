---
name: Observability
description: "Logs, metrics, traces, error tracking, health checks, and alerts for React/Vite + NestJS/Prisma/PostgreSQL apps, with request IDs, redaction, SLOs, and cost control."
---

# Observability

Use this skill when adding logging, metrics, tracing, error tracking, health checks, or alerts.

The goal is to answer three questions quickly:

1. Is the system healthy?
2. Where is it slow or failing?
3. What happened to this specific request?

## Pillars

| Pillar | Purpose | Typical tools |
| --- | --- | --- |
| Logs | What happened, with context | pino / nestjs-pino, platform logs |
| Metrics | Rates, errors, latency, saturation | Prometheus, OpenTelemetry, host metrics |
| Traces | End-to-end request path | OpenTelemetry, Sentry, vendor APM |
| Errors | Stack traces and release context | Sentry, platform error tracking |
| Health | Can it serve traffic? | `/health`, readiness probes |
| Alerts | Wake someone up | Provider alerts, Grafana, PagerDuty |

## Structured Logs

Use structured JSON logs, not free-form strings.

Minimum fields:

```json
{
  "level": "info",
  "time": "2026-01-01T00:00:00.000Z",
  "requestId": "req_123",
  "tenantId": "tenant_123",
  "userId": "user_123",
  "method": "GET",
  "path": "/api/tasks",
  "status": 200,
  "durationMs": 42,
  "service": "api",
  "env": "production"
}
```

Rules:

- Generate or accept a request ID at the edge; return it in the response header.
- Propagate it to downstream calls and include it in errors.
- Redact `authorization`, `cookie`, `set-cookie`, passwords, tokens, and PII.
- Log at the right level: debug (local), info (business events), warn (recoverable), error (unexpected).
- Do not log full request bodies by default.
- Do not log secrets or connection strings.

### NestJS with pino

```bash
yarn add nestjs-pino pino-http
```

```ts
// app.module.ts
import { LoggerModule } from "nestjs-pino";

LoggerModule.forRoot({
  pinoHttp: {
    level: process.env.LOG_LEVEL ?? "info",
    redact: {
      paths: [
        "req.headers.authorization",
        "req.headers.cookie",
        "res.headers.set-cookie",
        "*.password",
        "*.token",
        "*.accessToken",
      ],
      censor: "[redacted]",
    },
    customProps: (req) => ({ requestId: req.id }),
  },
});
```

Use the logger instead of `console.log`. Log business events with safe identifiers, not payload dumps.

### Frontend

- Use the host's runtime logs for build/deploy issues.
- Send runtime errors to Sentry or an equivalent with release and environment tags.
- Scrub PII and tokens before sending.
- Do not log tokens or full API responses in production.
- Add an error boundary so a component failure does not blank the app.

## Metrics

Track the RED signals for services and USE signals for resources:

- **Rate:** requests per second.
- **Errors:** 5xx rate, 4xx rate, failed jobs.
- **Duration:** p50/p95/p99 latency.
- **Utilization:** CPU, memory, DB connections, queue depth, disk.
- **Business:** signups, logins, orders, payments, task creation.

```bash
yarn add prom-client
```

Expose `/metrics` on an internal port or guard it. Do not expose sensitive labels.

Example metric names:

```text
http_requests_total{method,route,status}
http_request_duration_seconds{method,route}
db_connections_active
queue_jobs_waiting{queue}
queue_jobs_failed_total{queue}
```

Keep label cardinality low. Never use user IDs, emails, or raw URLs as labels.

## Traces

- Use OpenTelemetry for the API, database, queue, and external HTTP calls.
- Propagate `traceparent` and the request ID.
- Sample in production; use tail sampling for errors and slow requests if the vendor supports it.
- Trace the critical paths first: login, primary read/write, checkout, background job.
- Do not put secrets or PII in span attributes.

The exact SDK setup depends on the runtime and exporter. Keep it in one bootstrap file and load it before the Nest app starts.

## Health Checks

Expose:

- `GET /api/health/live` — process is up.
- `GET /api/health/ready` — database reachable, required dependencies configured.

```ts
// health.controller.ts
@Get("live")
live() {
  return { status: "ok" };
}

@Get("ready")
async ready() {
  await this.prisma.$queryRaw`SELECT 1`;
  return { status: "ok" };
}
```

- Do not make readiness depend on every optional dependency.
- Do not expose internal details publicly.
- Use the platform's health check to restart unhealthy instances.

## Error Tracking

- Capture unhandled server errors with request ID, route, release, and environment.
- Capture frontend errors with release, route, and browser context.
- Group by fingerprint; alert on new/high-volume issues.
- Scrub secrets and PII.
- Upload source maps for readable stack traces.
- Link the release to the commit SHA.

## Alerts

Alert on symptoms users feel, not every internal metric:

- 5xx rate above threshold for 5 minutes.
- p95 latency above target.
- Login failure spike.
- Queue backlog or failed jobs above threshold.
- Database connections near the limit.
- Disk or backup failure.
- Certificate expiry.

Each alert needs an owner, a runbook link, and a clear action. Avoid noisy alerts that nobody trusts.

## Dashboards

At minimum:

- Service overview: request rate, error rate, p95/p99 latency, saturation.
- Database: connections, slow queries, replication lag, disk.
- Queue: waiting, active, failed, retry rate.
- Frontend: Core Web Vitals, JS errors, release version.
- Business: the few metrics that indicate the product is working.

## Privacy and Cost

- Redact secrets, tokens, cookies, passwords, and PII.
- Set retention periods; do not keep debug logs forever.
- Sample traces and high-volume logs.
- Avoid high-cardinality metric labels.
- Review observability cost monthly.

## Implementation Order

1. Structured logs + request IDs.
2. Health/readiness endpoints.
3. Error tracking.
4. Core metrics and a dashboard.
5. Alerts on user-facing symptoms.
6. Traces on critical paths.
7. Business metrics.
8. Sampling/retention tuning.

## Checklist

- [ ] Request IDs are generated and propagated.
- [ ] Logs are structured and redacted.
- [ ] Frontend and backend errors are tracked with release context.
- [ ] Health and readiness endpoints exist.
- [ ] Core rate/error/duration metrics exist.
- [ ] Database and queue health are visible.
- [ ] Alerts are actionable and owned.
- [ ] Dashboards answer “healthy?” and “slow?”.
- [ ] PII/secrets are scrubbed.
- [ ] Retention and cost are reviewed.
