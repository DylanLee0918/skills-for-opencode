---
name: Web Performance
description: "Frontend and database performance guidance for React/Vite and NestJS/Prisma: rendering, bundle size, Core Web Vitals, N+1 queries, indexes, and caching."
---

# Web Performance

Use this skill when a page is slow, a query is slow, or a change could affect performance.

## Measure First

- Frontend: Lighthouse, Chrome Performance panel, React Profiler, Vite build output.
- Backend: request timing, database logs, `EXPLAIN (ANALYZE, BUFFERS)`, Prisma query logging.
- Production: real-user metrics and traces. Do not optimize from intuition alone.

State the baseline before and after. A change without a measurement is a guess.

## Frontend: Loading

- Split routes and heavy widgets with dynamic imports.
- Keep the initial bundle small; inspect Vite's build output for large chunks.
- Import only the modules you use. Avoid whole-library imports for one function.
- Preload critical fonts and above-the-fold assets.
- Use `loading="lazy"` for below-the-fold images.
- Serve modern image formats with explicit width/height.
- Set long-lived cache headers for hashed assets.
- Avoid render-blocking third-party scripts; load them after interaction when possible.

## Frontend: Rendering

- Measure before adding `memo`, `useMemo`, or `useCallback`.
- Keep lists virtualized when they render hundreds of rows.
- Avoid creating new objects/arrays in props for memoized children unless necessary.
- Use `useDeferredValue` or `useTransition` for expensive non-urgent updates.
- Move derived work out of render when it is genuinely expensive; otherwise compute it inline.
- Split context so unrelated consumers do not re-render together.
- Keep animations on `transform` and `opacity`; avoid layout thrashing.
- Zustand: select atomic values, use `useShallow` for object/array selectors, and never subscribe to the whole store in a hot component.
- Redux: select the smallest slice with `useSelector` and avoid returning new objects without a memoized selector.

## Core Web Vitals

| Metric | Target | Common causes |
| --- | --- | --- |
| LCP | ≤ 2.5s | Large hero image, slow server, render-blocking assets |
| INP | ≤ 200ms | Long tasks, heavy re-renders, large JS bundles |
| CLS | ≤ 0.1 | Images without dimensions, late-loading fonts/ads, layout shifts |

- Reserve space for async content and images.
- Use `font-display: swap` and preload the primary font.
- Avoid inserting banners above existing content after load.

## Backend: Query Performance

- Paginate list endpoints.
- Select only needed fields.
- Remove N+1 queries with `include`/`select` or batched queries.
- Add indexes for real filter, join, and sort patterns.
- Use cursor pagination for large or changing datasets.
- Avoid `COUNT(*)` on large tables when an approximate count is acceptable.
- Keep transactions short; do not make network calls inside them.
- Use `EXPLAIN` to verify index usage.

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, title
FROM tasks
WHERE tenant_id = $1 AND status = $2
ORDER BY created_at DESC
LIMIT 25;
```

Look for sequential scans on large tables, high rows-removed-by-filter counts, and sorts that spill to disk.

## Caching

- Cache only data with a clear invalidation strategy.
- Use HTTP cache headers for immutable assets.
- Use a shared cache (Redis) for expensive, reusable reads when the project has it.
- Avoid caching user-specific data in a shared key.
- Include tenant and permission scope in cache keys.
- Set TTLs and invalidation on writes.
- Do not cache secrets or PII without encryption and retention rules.

## Frontend Data Fetching

- Deduplicate requests with the data layer's cache keys.
- Prefetch likely next routes on hover/focus when appropriate.
- Avoid refetching on every focus unless freshness requires it.
- Use optimistic updates only with a reliable rollback.
- Keep query keys stable; include filters and tenant scope.

## API Performance

- Compress responses.
- Avoid over-fetching and under-fetching.
- Batch independent lookups.
- Add timeouts to external calls.
- Use streaming for large exports rather than building huge in-memory payloads.
- Rate limit expensive endpoints.

## Review Checklist

- [ ] Baseline measured.
- [ ] No new N+1 query.
- [ ] List endpoints paginated.
- [ ] Indexes match query patterns.
- [ ] Bundle impact considered.
- [ ] Images sized and lazy-loaded below the fold.
- [ ] No unnecessary re-render optimizations added without evidence.
- [ ] Caching has scoped keys and invalidation.
- [ ] External calls have timeouts.
