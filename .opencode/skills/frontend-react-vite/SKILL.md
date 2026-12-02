---
name: Frontend React + Vite
description: React 19, Vite, TypeScript patterns for portfolio-style apps, small Zustand apps, and large Redux/Saga apps, with a separate REST backend.
---

# Frontend: React 19 + Vite

Use this skill when implementing or reviewing UI in a React 19 + Vite + TypeScript frontend. The backend is a separate repository reached over REST.

## Identify the App Shape First

| Shape | Signals |
| --- | --- |
| Portfolio / marketing | `src/themes/`, `src/layouts/sections/`, `src/context/`, path aliases |
| Small app with Zustand | `src/stores/use*.ts` or `src/stores/slices/` |
| Large app with Redux/Saga | `src/modules/`, `src/saga/`, `src/store.ts` |

Use the shape the repo already has. Do not convert one into the other, and do not add a second state or styling system.

If the UX, layout, component states, or copy are not specified, load the `ui-design` skill or use `/ux` before implementing.

## Shared Rules

- React 19 function components and hooks.
- Vite; `import.meta.env.VITE_*` is public-only.
- TypeScript strict.
- Match the file's indentation and import style. Portfolio-style repos often use 4 spaces and aliases; Redux/Saga repos often use 2 spaces and relative imports.
- Match the file's component/export style. Portfolio uses `FunctionComponent<Props>` + default exports.
- Every data view has loading, empty, error, and success states.
- Stable IDs for list keys. Never use the index for reorderable lists.
- Do not hardcode API URLs.
- Do not add dependencies without asking.

## Portfolio Pattern

### Structure

```text
src/
  assets/          fonts, images, icons, index.ts barrels
  components/      Button/ButtonTheme.tsx, Card/Card.tsx
  constants/       navigation, mock data, framer-motion variants
  context/         ThemeContext.tsx, ThemeProvider.tsx
  hooks/           useLocalStorage.ts, useThemeMode.ts
  layouts/         navigation/, footer/, sections/<section>/
  themes/          default/components/{light,dark}/*.ts, types.ts
  App.tsx
  main.tsx
```

### Aliases

`@src/*`, `@components/*`, `@hooks/*`, `@utils/*`, `@assets/*` are configured in `vite.config.ts` and `tsconfig.app.json`. Use them consistently.

```tsx
import { useThemeContext } from "@src/context/ThemeContext";
import Card from "@components/Card/Card";
```

### Theme and Styling

- Tailwind v4 utilities + styled-components theme tokens.
- Theme tokens are typed in `src/themes/types.ts` and wired through `DefaultTheme`.
- `useTheme()` returns the active token object; tokens are Tailwind class strings.
- When adding a token, update `src/themes/types.ts`, `light/*.ts`, and `dark/*.ts`.

```tsx
const theme = useTheme();

<button
  className={`px-6 py-3 rounded-xl ${theme.button.filled.normal.bg} ${theme.button.filled.normal.text} ${theme.button.filled.hover?.bg}`}
>
  Download CV
</button>
```

- `styled-components` is used for layout wrappers and MUI component wrappers where the project already does.
- `framer-motion` variants live in `src/constants/variants`; reuse them.

```tsx
<motion.div variants={itemVariants} initial="hidden" animate="visible">
  ...
</motion.div>
```

### Sections

- New sections go under `src/layouts/sections/<section>/`.
- Add the section to `App.tsx` with `lazy` + `Suspense` if it is below the fold.
- Keep constants in the section's `constants/` folder.

### State

- Local state for UI flags.
- Context for theme and other app-wide UI concerns.
- No Redux, no Zustand, no server data, no API calls in a static portfolio-style app unless the task requires it.

## Redux/Saga Pattern

### Structure

```text
src/
  components/      shared presentational components
  features/        screens connected to Redux
  hooks/
  modules/
    reducers.ts    combineReducers + RootState
    <feature>/
      actions.ts
      reducers.ts
      types.ts
  pages/
  saga/
    index.ts       rootSaga
    <feature>.ts   workers + watchers
  store.ts
  types/Redux.ts
```

### Styling

- MUI 6 + styled-components. Do not add Tailwind.
- Wrap MUI primitives with styled-components only where the file already does.
- Keep responsive behavior in the existing pattern.

### State and Data

- Redux Toolkit + redux-saga. Load the `redux-saga` skill for the full pattern.
- Server data belongs in the store; sagas perform the requests.
- Components dispatch actions and select the smallest slice.
- Prefer typed `useAppSelector`/`useAppDispatch` in new code; leave existing `connect` components alone.
- Model `isLoading`, `data`/`list`, and `error` explicitly.
- Keep action constants exact; a typo silently breaks watchers/reducers.

```tsx
const dispatch = useAppDispatch();
const { list, isLoading, error } = useAppSelector(
  (state) => state.pokemonList.pokemon,
);

useEffect(() => {
  dispatch(getPokemonList());
}, [dispatch]);

if (isLoading) return <Skeleton />;
if (error) return <ErrorMessage message={error} />;
if (list.length === 0) return <EmptyState />;

return (
  <ul>
    {list.map((pokemon) => (
      <li key={pokemon.name}>{pokemon.name}</li>
    ))}
  </ul>
);
```

## Zustand Pattern

Use Zustand for a **small app** (roughly 1-3 contributors and 1-5 feature domains).

```text
src/
  stores/
    useAuthStore.ts
    useTaskStore.ts
    useUiStore.ts
  # or when one store grows:
  stores/
    useBoundStore.ts
    slices/
      authSlice.ts
      taskSlice.ts
```

Rules:

- Use `create<State>()(...)` for TypeScript.
- Keep state and actions together.
- Select the smallest value in components; use `useShallow` for object/array selectors.
- Model `isLoading`, `data`, and `error` explicitly.
- Use `devtools` as the outermost middleware and `persist` inside it.
- Persist only selected fields with `partialize`; add `version` + `migrate` when the shape changes.
- Reset stores between tests.
- For complex async orchestration, recommend Redux Toolkit + Redux-Saga instead.
- Load the `zustand` skill for the full pattern.

Do not use Zustand and Redux for the same domain.

## API Layer for a Separate Backend

- Base URL: `import.meta.env.VITE_API_URL` (or the existing env name).
- Keep calls in `src/api/`, `src/services/`, the feature's `api.ts`, or the saga layer.
- Normalize errors once:
  - Network failure.
  - HTTP error with a safe message.
  - Validation error with field details.
- Add credentials/tokens per the backend auth design.
- When the REST contract changes, update frontend types and backend DTOs together.
- If OpenAPI types are generated, regenerate instead of hand-editing.
- If types are copied manually, note the backend source of truth.

## Effects

- Effects synchronize with external systems, not derive state.
- Include every reactive dependency or restructure.
- Clean up subscriptions, timers, observers, and in-flight requests.
- Use functional updates when the next state depends on the previous one.
- Do not call `setState` during render.

```tsx
useEffect(() => {
  const controller = new AbortController();
  void loadTask(taskId, controller.signal);
  return () => controller.abort();
}, [taskId]);
```

## Forms

- Use the project's form approach or native controlled forms.
- Client validation is UX; server validation is correctness.
- Show field-level and form-level errors.
- Disable submit while pending and prevent double submission.
- Preserve input on recoverable errors.

## Accessibility

- Semantic elements first: `button`, `a`, `label`, `nav`, `main`.
- Every input has a label; every icon-only button has an accessible name.
- Keyboard flow and visible focus are mandatory.
- Dialogs trap focus and restore it on close.
- See the `frontend-accessibility` skill.

## Testing

- If the repo has Vitest + React Testing Library, test behavior and states.
- If it has no test setup, say so and propose adding Vitest + RTL before writing tests.
- Mock at the network/saga boundary.
- Add Playwright only when the project is ready for E2E.

## Verification

```bash
yarn lint
yarn build   # tsc -b && vite build
yarn test    # only if the script exists
```

Do not claim a `typecheck` or `test` script exists if it does not. Report what ran.
