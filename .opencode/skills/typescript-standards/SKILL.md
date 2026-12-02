---
name: TypeScript Standards
description: "Strict TypeScript conventions for React/Vite and NestJS code: honest types, boundary validation, discriminated unions, immutability, and safe error handling."
---

# TypeScript Standards

Use this skill when writing or reviewing TypeScript in the frontend or backend.

## Compiler Baseline

Match the repo.

- Typical Vite apps use `strict: true`.
- Some NestJS repos use partial strictness such as `strictNullChecks` with `noImplicitAny: false`.
- Do not weaken a repo's settings, and do not flip global strictness as part of an unrelated change.

For new projects, a healthy baseline:

```json
{
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "noImplicitOverride": true,
    "noFallthroughCasesInSwitch": true,
    "forceConsistentCasingInFileNames": true
  }
}
```

Adopt stricter flags gradually if the repository cannot enable them yet. Do not weaken settings to hide errors.

## Type Rules

- No `any`. Use `unknown` at boundaries and narrow it.
- Prefer inference for locals; annotate public function signatures and exported contracts.
- Use `type` for unions, intersections, and aliases; use `interface` for extendable object contracts when the project does.
- Prefer discriminated unions over a bag of optional booleans.
- Use `satisfies` to validate a value without widening its type.
- Use `as const` for literal tables and configuration.
- Avoid type assertions (`as`) except at a validated boundary. Never assert away `null`.
- Do not use non-null assertions (`!`) on values that can genuinely be missing.
- Use branded types for IDs only when mixing IDs is a real bug risk:

```ts
type Brand<T, B extends string> = T & { readonly __brand: B };
type UserId = Brand<string, "UserId">;
type TenantId = Brand<string, "TenantId">;
```

## Discriminated Unions

```ts
type AsyncState<T> =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; data: T }
  | { status: "error"; error: Error };

function render(state: AsyncState<Task[]>) {
  switch (state.status) {
    case "idle": return <Empty />;
    case "loading": return <Spinner />;
    case "success": return <List items={state.data} />;
    case "error": return <ErrorView error={state.error} />;
    default: return assertNever(state);
  }
}
```

This removes invalid combinations and makes exhaustiveness checkable.

## Boundary Validation

External data is `unknown` until validated:

- HTTP responses
- Request bodies, query params, and headers
- Environment variables
- `localStorage` / `sessionStorage`
- Webhook payloads
- Parsed CSV/JSON files

Use Zod, Valibot, class-validator, or the project's existing schema tool. Do not cast `response.json() as User`.

```ts
const TaskSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(1),
  status: z.enum(["todo", "doing", "done"]),
});

const task = TaskSchema.parse(await response.json());
```

## Immutability

- Return new objects/arrays; do not mutate inputs.
- Use spread, `map`, `filter`, and `toSorted`/`toReversed` where available.
- Be explicit when mutation is intentional and local (for example, a builder).
- In React, never mutate props or state objects in place.

## Error Handling

- Throw `Error` subclasses, not strings.
- Use typed domain errors on the backend.
- Narrow `unknown` in `catch`:

```ts
try {
  await save();
} catch (error) {
  const message = error instanceof Error ? error.message : "Unknown error";
  logger.error({ err: error }, message);
  throw new SaveFailedError(message, { cause: error });
}
```

- Do not swallow errors with empty `catch` blocks.
- Do not log secrets or full PII payloads.
- In React, surface a safe message and keep technical detail in the console or error service.

## Async

- Always `await` or explicitly handle returned promises.
- Do not use `async` callbacks where the caller ignores the returned promise (`forEach` with `async`).
- Use `Promise.all` for independent work; use `Promise.allSettled` when partial failure is acceptable.
- Add cancellation (`AbortSignal`) to fetches tied to UI lifecycle or request timeouts.
- Avoid floating promises; if intentional, mark with `void` and explain why.

## Null and Undefined

- Prefer optional properties over `null` in domain types unless the database or API uses `null`.
- Normalize at boundaries so the rest of the code has one representation.
- Use early returns and guards instead of deep optional chaining.
- With `noUncheckedIndexedAccess`, handle `undefined` from array access.

## Module Boundaries

- Export the smallest surface needed.
- Avoid barrel files that create cycles or hide imports.
- Keep shared contracts in a shared package, not copied between web and API.
- Use `import type` for type-only imports when the lint rules require it.
- Do not import server-only code into the frontend bundle.

## Naming

- `PascalCase` for types, components, and classes.
- `camelCase` for variables, functions, and properties.
- `SCREAMING_SNAKE_CASE` for true constants.
- Boolean names read as predicates: `isLoading`, `hasAccess`, `canEdit`.
- Event handlers describe intent: `handleSubmit`, not `onClick2`.

## Review Checklist

- [ ] No `any` or unjustified assertions.
- [ ] Public contracts typed.
- [ ] External data validated.
- [ ] Errors typed and handled.
- [ ] No floating promises.
- [ ] Immutable updates.
- [ ] No server-only imports in client code.
- [ ] Strict compiler settings not weakened.
