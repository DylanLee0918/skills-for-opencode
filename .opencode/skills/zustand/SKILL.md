---
name: Zustand State Management
description: "Zustand 5 best practices for small React apps: typed stores, colocated actions, atomic selectors, useShallow, async actions, persist/devtools, slices, reset, and testing."
---

# Zustand State Management

Use this skill for **small projects** where Zustand is the chosen state manager. For large projects, use Redux Toolkit + Redux-Saga instead (see the `redux-saga` skill).

## When to Choose Zustand vs Redux/Saga

Choose **Zustand** when most of these are true:

- 1-3 regular contributors.
- Roughly 1-5 feature domains.
- Mostly client/UI state plus a few server-backed entities.
- Simple request/response async work.
- Fast iteration matters more than strict event conventions.
- You want minimal boilerplate and no provider.

Choose **Redux Toolkit + Redux-Saga** when most of these are true:

- Multiple teams or 4+ regular contributors.
- 6+ feature domains, or the app is expected to grow into that.
- Complex async workflows: multi-step orchestration, cancellation, debouncing, retries, waterfalls, background sync.
- Many normalized entities with cross-domain workflows.
- You need a strict action log, time-travel debugging, or shared conventions across teams.
- The repository already uses Redux/Saga.

Rules:

- Do not use both Redux and Zustand for the same domain.
- Do not migrate an existing Redux/Saga app to Zustand unless asked.
- Do not add Zustand to a static portfolio; use local state and context.
- If two or more “big project” signals are already true, start with Redux/Saga instead of planning a later rewrite.
- If unsure on a new small app, start with Zustand using domain stores; revisit if the complexity signals appear.

These are heuristics, not hard rules. The repository, team constraints, and existing conventions win.

## Install

```bash
yarn add zustand
```

Zustand ships its own `persist`, `devtools`, `immer`, `combine`, and `subscribeWithSelector` middleware. You do not need a provider.

## Store Structure

### Small app: domain stores

```text
src/
  stores/
    useAuthStore.ts
    useUiStore.ts
    useCartStore.ts
```

One store per domain is fine for a small app. Do not create one giant store with unrelated concerns.

### Larger app: slices

```text
src/
  stores/
    useBoundStore.ts
    slices/
      authSlice.ts
      cartSlice.ts
      uiSlice.ts
```

Use the slices pattern when the app has outgrown domain stores but still uses Zustand, or when related domains must update together.

## TypeScript Store

Use the curried `create<T>()(...)` form so the store type is inferred correctly.

```ts
// src/stores/useTaskStore.ts
import { create } from "zustand";
import { devtools, persist } from "zustand/middleware";

export type Task = {
  id: string;
  title: string;
  done: boolean;
};

type TaskState = {
  tasks: Task[];
  isLoading: boolean;
  error: string | null;
  fetchTasks: () => Promise<void>;
  addTask: (title: string) => void;
  toggleTask: (id: string) => void;
  reset: () => void;
};

const initialState = {
  tasks: [] as Task[],
  isLoading: false,
  error: null as string | null,
};

export const useTaskStore = create<TaskState>()(
  devtools(
    persist(
      (set, get) => ({
        ...initialState,

        fetchTasks: async () => {
          set({ isLoading: true, error: null });
          try {
            const response = await fetch(`${import.meta.env.VITE_API_URL}/tasks`);
            if (!response.ok) throw new Error("Could not load tasks");
            const tasks: Task[] = await response.json();
            set({ tasks, isLoading: false });
          } catch (error) {
            set({
              isLoading: false,
              error: error instanceof Error ? error.message : "Unknown error",
            });
          }
        },

        addTask: (title) =>
          set((state) => ({
            tasks: [
              ...state.tasks,
              { id: crypto.randomUUID(), title, done: false },
            ],
          })),

        toggleTask: (id) =>
          set((state) => ({
            tasks: state.tasks.map((task) =>
              task.id === id ? { ...task, done: !task.done } : task,
            ),
          })),

        reset: () => set(initialState),
      }),
      {
        name: "task-store",
        partialize: (state) => ({ tasks: state.tasks }),
      },
    ),
    { name: "TaskStore" },
  ),
);
```

Notes:

- Actions live next to state. Use `set` for updates and `get` when an action needs the current state.
- Keep async actions in the store unless the project prefers external action modules. External actions are supported and help code splitting, but pick one style per feature.
- Return new objects/arrays. Do not mutate state directly.
- Keep derived values out of the store. Compute them with selectors.

## Selectors and Re-renders

Select the smallest value a component needs:

```tsx
const tasks = useTaskStore((state) => state.tasks);
const addTask = useTaskStore((state) => state.addTask);
```

Selecting the whole store re-renders on every change:

```tsx
// BAD: subscribes to everything
const store = useTaskStore();
```

Use `useShallow` when a selector returns an object or array:

```tsx
import { useShallow } from "zustand/react/shallow";

const { tasks, isLoading } = useTaskStore(
  useShallow((state) => ({ tasks: state.tasks, isLoading: state.isLoading })),
);
```

- Prefer one atomic selector per value when practical.
- Use `useShallow` for grouped selections and derived arrays/objects.
- Do not wrap every selector in `useShallow`; use it when the selector creates a new reference.
- Actions are stable references and can be selected directly.

## Async Actions

- Model `isLoading`, `data`, and `error` explicitly.
- Set loading before the request and clear it in both success and failure paths.
- Validate or narrow API responses before storing them.
- Guard against stale responses when inputs change. Use `AbortController` or capture a request ID.

```ts
fetchTask: async (id, signal) => {
  set({ isLoading: true, error: null });
  try {
    const response = await fetch(`${import.meta.env.VITE_API_URL}/tasks/${id}`, {
      signal,
    });
    if (!response.ok) throw new Error("Could not load task");
    const task: Task = await response.json();
    set({ task, isLoading: false });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return;
    set({
      isLoading: false,
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
},
```

For complex server caching (dedupe, background refetch, cache invalidation), consider TanStack Query alongside Zustand instead of rebuilding a cache. Do not duplicate the same server data in both without a reason.

## Middleware

Recommended order:

```ts
create<State>()(
  devtools(
    persist(
      (set) => ({ ... }),
      { name: "app-store" },
    ),
    { name: "AppStore" },
  ),
);
```

- `devtools` goes **last** (outermost) so it sees the final `set`/`setState`.
- Apply middleware only to the combined store, not to individual slices.
- Use `persist` inside `devtools`, as shown.
- Use `immer` only if the team prefers draft-style updates; add `yarn add immer` first. Plain spreads are fine and avoid an extra dependency.
- Add `subscribeWithSelector` only when you need subscriptions with selector equality. The exact order of additional middleware depends on their type mutators; keep `devtools` last and check the official middleware docs.

## Persist

`PersistedState` below is the type returned by `partialize` for your store.

```ts
persist(
  (set) => ({ ... }),
  {
    name: "app-store",
    storage: createJSONStorage(() => localStorage),
    partialize: (state) => ({ theme: state.theme }),
    version: 1,
    migrate: (persisted, version) => {
      if (version === 0) {
        // transform old shape here
      }
      return persisted as PersistedState;
    },
  },
);
```

Rules:

- Persist only what must survive a reload; use `partialize`.
- Do not persist secrets, tokens, passwords, or large derived data.
- Bump `version` and write `migrate` when the persisted shape changes.
- Use `createJSONStorage(() => sessionStorage)` for session-scoped data.
- For async storage, handle hydration before rendering dependent UI (`hasHydrated`, `onFinishHydration`, or a hydration hook).
- Clear persisted data on logout: reset the store and call `useAuthStore.persist.clearStorage()`.

## Reset

```ts
reset: () => set(store.getInitialState(), true),
```

or keep an `initialState` object and `set(initialState)`. Use `true` only when replacing the whole state; otherwise keep the merge behavior.

## Slices Pattern

```ts
import { create, type StateCreator } from "zustand";

type BearSlice = {
  bears: number;
  addBear: () => void;
};

type FishSlice = {
  fishes: number;
  addFish: () => void;
};

const createBearSlice: StateCreator<BearSlice & FishSlice, [], [], BearSlice> = (set) => ({
  bears: 0,
  addBear: () => set((state) => ({ bears: state.bears + 1 })),
});

const createFishSlice: StateCreator<BearSlice & FishSlice, [], [], FishSlice> = (set) => ({
  fishes: 0,
  addFish: () => set((state) => ({ fishes: state.fishes + 1 })),
});

export const useBoundStore = create<BearSlice & FishSlice>()((...a) => ({
  ...createBearSlice(...a),
  ...createFishSlice(...a),
}));
```

Use slices when one store has several related domains. Apply middleware on the bound store only.

## Store Outside React

Use the store API for non-React code, route guards, or analytics:

```ts
const tasks = useTaskStore.getState().tasks;
useTaskStore.getState().addTask("Write tests");
useTaskStore.setState({ isLoading: false });

const unsubscribe = useTaskStore.subscribe((state) => {
  // react to changes outside React
});
```

Use this sparingly; React components should subscribe through selectors.

## Testing

### Reset stores between tests

```ts
import { beforeEach } from "vitest";
import { useTaskStore } from "./useTaskStore";

beforeEach(() => {
  useTaskStore.setState(useTaskStore.getInitialState(), true);
});
```

For a suite of stores, register reset functions when creating stores (see the official testing guide). Do not let state leak between tests.

### Test store logic directly

```ts
it("toggles a task", () => {
  useTaskStore.setState({ tasks: [{ id: "1", title: "Test", done: false }] });

  useTaskStore.getState().toggleTask("1");

  expect(useTaskStore.getState().tasks[0]?.done).toBe(true);
});
```

### Test components with RTL

- Render the component with the providers it needs.
- Set store state with `useTaskStore.setState(...)` before rendering.
- Mock the network with MSW, not the store.
- Query by role/label and assert user-visible behavior.

### Auto-reset mock

The official guide provides a `__mocks__/zustand.ts` that records `getInitialState()` and resets every store in `afterEach`. Use it if the app has many stores; otherwise the explicit `beforeEach` reset is enough.

## Common Mistakes

- Selecting the whole store and re-rendering on every change.
- Creating a new object in a selector without `useShallow`.
- Mutating state directly instead of returning new objects.
- Putting derived values in state instead of selectors.
- Persisting the entire store, including loading flags, errors, or secrets.
- Forgetting `version`/`migrate` when the persisted shape changes.
- Applying `persist`/`devtools` inside individual slices instead of the bound store.
- Using Zustand and Redux for the same domain.
- Using Zustand for complex multi-step async orchestration that needs saga-style control.
- Forgetting to reset stores between tests.

## References

- Learn: <https://zustand.docs.pmnd.rs/learn/>
- Comparison with Redux: <https://zustand.docs.pmnd.rs/learn/getting-started/comparison>
- TypeScript: <https://zustand.docs.pmnd.rs/learn/guides/beginner-typescript>
- `useShallow`: <https://zustand.docs.pmnd.rs/learn/guides/prevent-rerenders-with-use-shallow>
- Slices: <https://zustand.docs.pmnd.rs/learn/guides/slices-pattern>
- Persist: <https://zustand.docs.pmnd.rs/reference/integrations/persisting-store-data>
- Testing: <https://zustand.docs.pmnd.rs/learn/guides/testing>
- Reset: <https://zustand.docs.pmnd.rs/learn/guides/how-to-reset-state>
