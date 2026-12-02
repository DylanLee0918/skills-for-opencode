---
name: Redux Toolkit + Redux-Saga
description: Module, action, reducer, saga, store, selector, and testing patterns for React apps using Redux Toolkit and redux-saga, including the module/saga structure.
---

# Redux Toolkit + Redux-Saga

Use this skill when the repository uses Redux Toolkit with `redux-saga`. Keep the existing pattern; do not migrate to another state library.

## Project Layout

```text
src/
  modules/
    reducers.ts            combineReducers -> root reducer + RootState
    <feature>/
      actions.ts           action creators
      reducers.ts          reducer + initial state
      types.ts             Actions constants, state shape, action unions
  saga/
    index.ts               rootSaga (all/fork)
    <feature>.ts           workers + watchers
  store.ts                 configureStore + saga middleware + AppDispatch
  features/                screens connected to Redux
  pages/                   route-level pages
  types/Redux.ts           shared Action/Response types
```

One feature has one module and one saga file. Do not put feature logic in a global `actions.ts`.

## Store

```ts
// src/store.ts
import { configureStore } from "@reduxjs/toolkit";
import createSagaMiddleware from "redux-saga";
import reducers from "./modules/reducers";
import { rootSaga } from "./saga";

const sagaMiddleware = createSagaMiddleware();

const store = configureStore({
  reducer: reducers,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      thunk: false, // this app uses sagas, not thunks
      serializableCheck: false,
    }).concat(sagaMiddleware),
});

sagaMiddleware.run(rootSaga);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export default store;
```

Rules:

- `thunk: false` when the app is saga-driven.
- Run `rootSaga` once after the store is created.
- Export `RootState` and `AppDispatch` from the store.
- Provide the store with `<Provider store={store}>` at the app root.

## Types and Action Constants

```ts
// src/modules/pokemon/types.ts
import type { Action } from "../../types/Redux";

export const Actions = {
  GET_POKEMON_START: "@pokemon/GET_POKEMON_START",
  GET_POKEMON_FULFILLED: "@pokemon/GET_POKEMON_FULFILLED",
  GET_POKEMON_REJECTED: "@pokemon/GET_POKEMON_REJECTED",
  GET_POKEMON_DETAILS_START: "@pokemon/GET_POKEMON_DETAILS_START",
  GET_POKEMON_DETAILS_FULFILLED: "@pokemon/GET_POKEMON_DETAILS_FULFILLED",
  GET_POKEMON_DETAILS_REJECTED: "@pokemon/GET_POKEMON_DETAILS_REJECTED",
} as const;
```

- Use the `@feature/ACTION` convention.
- Constants must be exact. A leading space or typo (for example `" @pokemon/GET_POKEMON_REJECTED"`) silently breaks the watcher/reducer match. Prefer deriving the union type from the `Actions` object so a typo becomes a type error.
- Keep action creators and unions in the same feature.

```ts
// src/modules/pokemon/actions.ts
import { Actions } from "./types";

export const getPokemonList = () => ({
  type: Actions.GET_POKEMON_START,
  payload: undefined,
});

export const getPokemonByName = (name: string) => ({
  type: Actions.GET_POKEMON_DETAILS_START,
  payload: name,
});
```

Keep the shared `Action<T, P>` type if the project has it:

```ts
export interface Action<T, P = undefined> {
  type: T;
  payload: P extends infer Q ? Q : undefined;
}
```

## State and Reducer

```ts
// src/modules/pokemon/types.ts
export interface PokemonState {
  pokemon: {
    isLoading: boolean;
    list: PokemonList[];
    error: string | null;
  };
  pokemonDetail: {
    isLoading: boolean;
    data: PokemonDetails | null;
    error: string | null;
  };
}
```

Model loading, data, and error explicitly. Do not use one boolean for every request in the feature.

```ts
// src/modules/pokemon/reducers.ts
import update from "immutability-helper";
import { Actions, type PokemonState, type PokemonTypes } from "./types";

const initialState: PokemonState = {
  pokemon: { isLoading: false, list: [], error: null },
  pokemonDetail: { isLoading: false, data: null, error: null },
};

export const pokemonReducer = (
  state = initialState,
  action: PokemonTypes,
): PokemonState => {
  switch (action.type) {
    case Actions.GET_POKEMON_START:
      return update(state, {
        pokemon: { isLoading: { $set: true }, error: { $set: null } },
      });

    case Actions.GET_POKEMON_FULFILLED:
      return update(state, {
        pokemon: {
          isLoading: { $set: false },
          list: { $set: [...action.payload] },
        },
      });

    case Actions.GET_POKEMON_REJECTED:
      return update(state, {
        pokemon: {
          isLoading: { $set: false },
          error: { $set: "Could not load Pokémon." },
        },
      });

    default:
      return state;
  }
};
```

- Return the existing state object unchanged in `default`; do not clone for no reason.
- Keep action payload types aligned with the reducer state. If the saga returns `response.data`, store `response.data`, not `{ data: response.data }`, unless the state type says so.
- The repo uses `immutability-helper`; keep it if present. `createSlice` is a valid alternative only if the project is already migrating.

## Sagas

### Worker

```ts
// src/saga/pokemon.ts
import axios from "axios";
import { call, put } from "redux-saga/effects";
import type { SagaIterator } from "redux-saga";
import { Actions } from "../modules/pokemon/types";

export function* getPokemon(): SagaIterator {
  try {
    const response = yield call(
      axios.get,
      `${import.meta.env.VITE_API_URL}/pokemon?limit=151`,
    );

    yield put({
      type: Actions.GET_POKEMON_FULFILLED,
      payload: response.data.results,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Error fetching Pokémon list:", message);
    yield put({ type: Actions.GET_POKEMON_REJECTED, payload: undefined });
  }
}
```

### Watcher and Root

```ts
// src/saga/pokemon.ts
import { all, takeLatest } from "redux-saga/effects";

export function* pokemonWatchers() {
  yield all([
    takeLatest(Actions.GET_POKEMON_START, getPokemon),
    takeLatest(Actions.GET_POKEMON_DETAILS_START, getPokemonDetail),
  ]);
}
```

```ts
// src/saga/index.ts
import { all, fork } from "redux-saga/effects";
import { pokemonWatchers } from "./pokemon";

export function* rootSaga() {
  yield all([fork(pokemonWatchers)]);
}
```

Rules:

- `takeLatest` — only the newest request matters (search, detail-by-id, filter changes). Earlier in-flight work is cancelled.
- `takeEvery` — every action must be processed (analytics, audit writes, independent mutations).
- Add a new feature by creating `saga/<feature>.ts` and adding its watcher to `rootSaga`.
- Use `call` for effects, `put` to dispatch, `select` to read state, `fork` for non-blocking child work.
- Keep `try/catch` around every request and always dispatch a rejected action.
- Do not mutate action payloads.

### API Layer

Do not hardcode base URLs in sagas. Add a small client:

```ts
// src/api/client.ts
import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
});
```

Then use `call(api.get, "/pokemon")`. Normalize errors in one place where practical.

## Components

### Typed Hooks (preferred for new code)

```tsx
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "../store";
import { getPokemonList } from "../modules/pokemon/actions";

export function PokemonList() {
  const dispatch = useDispatch<AppDispatch>();
  const { list, isLoading, error } = useSelector(
    (state: RootState) => state.pokemonList.pokemon,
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
}
```

For a reusable typed hook:

```ts
// src/hooks/redux.ts
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "../store";

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
```

### Existing `connect` Components

The repo has `connect`-based components. Leave them alone unless the task requires changing them. If you add a new screen, prefer the typed hooks. Do not mix both patterns in the same new file.

### Selectors

- Keep selectors close to the module when they are simple.
- Use `createSelector` only when a derived value is expensive or reused.
- Never select the whole store; select the smallest slice.

## Common Pitfalls

- **Action constant mismatch** — a typo or leading space breaks the watcher/reducer. Derive types from `Actions`.
- **Payload mismatch** — saga payload and reducer state must agree. Do not wrap `response.data` inconsistently.
- **Missing rejected handling** — every request needs a failure branch that clears loading and sets an error.
- **`takeLatest` misuse** — it cancels earlier requests; do not use it for writes that must all complete.
- **Index keys** — use a stable ID (name/ID) for lists, not the array index.
- **Navigation in `setTimeout`** — navigate after the state update, not with an arbitrary delay.
- **Stale state in sagas** — use `select` to read current state instead of closing over an old value.
- **Serializable check** — if disabled, keep non-serializable values out of Redux anyway.

## Testing Sagas

If the project adds tests, use Vitest with `redux-saga-test-plan` or `runSaga`:

```ts
import { expectSaga } from "redux-saga-test-plan";
import { getPokemon } from "./pokemon";
import { Actions } from "../modules/pokemon/types";

it("dispatches fulfilled with the list", async () => {
  await expectSaga(getPokemon)
    .provide([[call(api.get, "/pokemon?limit=151"), { data: { results: [] } }]])
    .put({ type: Actions.GET_POKEMON_FULFILLED, payload: [] })
    .run();
});
```

Also test the reducer directly for start/success/failure transitions.

## Verification

If the app currently has no test setup, run what exists:

```bash
yarn lint
yarn build   # tsc -b && vite build
```

If you add tests, add a `test` script first and run it. Do not claim tests passed when no test script exists.
