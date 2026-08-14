# Mini Pokédex

A single-page Angular app to browse Pokémon and build a team, built against
the public [PokéAPI GraphQL endpoint](https://beta.pokeapi.co/graphql/v1beta)
for reads and a local mock GraphQL server for team mutations.

## Stack

Angular 18 (standalone components, signals, `OnPush` everywhere), RxJS 7,
a hand-rolled `BehaviorSubject` store (no NgRx/Akita/NgXS), Reactive Forms,
and a dependency-free SVG radar chart.

## Setup

```bash
npm install
```

You need **two processes running at once**:

**1. The Angular dev server** (talks to the public PokéAPI directly):

```bash
npm start
# -> http://localhost:4200
```

**2. The local mock GraphQL server** (serves teams/trainers, used for the
Team Builder's create/delete mutations):

```bash
npm run mock-server
# -> http://localhost:4000 (json-graphql-server, backed by db.js)
```

The Pokédex tab works with just the dev server running (it only reads from
the public API). The Teams tab needs the mock server running on port 4000 —
if it's down, the team list will show the app's error state with a Retry
button rather than failing silently.

## Testing

```bash
npm test
```

Runs the Karma/Jasmine unit suite, including:

- `src/app/teams/state/team.store.spec.ts` — optimistic create (temp id →
  server id) and rollback-on-failure for `TeamStore`
- `src/app/pokedex/state/pokemon.selectors.spec.ts` — derived
  search/type-filter/sort/pagination selectors
- `src/app/teams/components/team-form/team-name.validator.spec.ts` — the
  async unique-team-name validator (including the empty-value and
  API-failure edge cases)

## Project structure

```
src/app/
├── core/graphql/            # Shared GraphQL request wrapper (retry/timeout/error normalization)
├── common/                  # Cross-feature building blocks
│   ├── components/          # empty-state, error-state, skeleton-block, toast
│   ├── constants/           # endpoints, debounce/page-size/team-limit constants
│   ├── models/              # AsyncState<T> — the loading/empty/error/success contract
│   └── utils/                # type guards, Pokémon-type → color mapping
├── pokedex/
│   ├── models/               # Pokemon model + derived helpers (totalBaseStat, statValue)
│   ├── services/              # PokemonApiService (PokéAPI GraphQL queries)
│   ├── state/
│   │   ├── pokemon.store.ts      # BehaviorSubject store + in-memory Pokémon cache
│   │   └── pokemon.selectors.ts  # debounced search → filter → sort → paginate pipeline
│   ├── components/            # pokedex-table, pokemon-detail-panel, stat-radar-chart, type-badge
│   └── pokedex-page/          # route container wiring table + detail panel
└── teams/
    ├── models/                # Team model
    ├── services/               # TeamApiService (mock-server GraphQL queries/mutations)
    ├── state/team.store.ts     # BehaviorSubject store, optimistic create/delete + rollback
    ├── components/
    │   ├── team-form/            # reactive form, async unique-name validator, chips
    │   ├── pokemon-autocomplete/ # debounced typeahead over the shared Pokémon cache
    │   └── team-card/             # roster + computed() type distribution / stat total
    └── teams-page/               # route container; persists selected team id via effect()
```

Naming follows `DEVELOPER_GUIDE.md`: `*.component.ts/html/scss`,
`*.service.ts`, `*.model.ts`, `*.store.ts`. Commits follow Conventional
Commits (`feat(pokedex): …`, `fix(teams): …`) — see `git log` for the history
as the app was built up feature-by-feature.

## Architecture notes

- **UI states are a first-class contract, not an afterthought.** Every async
  view (`AsyncState<T>` in `common/models/async-state.model.ts`) carries a
  `status: 'idle' | 'loading' | 'success' | 'error'` plus `data` and `error`.
  Components `@switch` on `status` and render a skeleton, the shared
  `EmptyStateComponent`/`ErrorStateComponent`, or the real content — never a
  blank screen. Skeletons use fixed-size placeholder blocks to avoid layout
  jumps, and every error state renders a Retry button wired back to the
  store's `retry()`/`loadTeams()` method.
- **One store per feature, both `BehaviorSubject`-based.** `PokemonStore`
  caches every fetched Pokémon by id (so the table, detail panel, and team
  autocomplete never refetch the same Pokémon twice) and exposes a single
  `listState$`. `TeamStore` owns the team list and both mutations.
- **Optimistic updates live entirely in the store, not the component.**
  `TeamStore.createTeam()` inserts a team with a temporary negative id
  immediately, then reconciles with the server response or rolls back to the
  prior snapshot and fires an error toast on failure. `deleteTeam()` follows
  the same shape (remove immediately, restore-at-index on failure). This
  keeps `TeamFormComponent`/`TeamCardComponent` simple — they just call a
  method and re-render off the store's stream.
- **Selectors are pure derivations over the store's stream plus a filters
  `BehaviorSubject`.** `PokemonSelectors` chains
  `debounceTime → distinctUntilChanged → switchMap` for search, then
  `combineLatest`s search/type/sort/paging into a single `view$` with
  `shareReplay(1)` so the table only recomputes when an actual dependency
  changes (not on every keystroke before the debounce fires).
- **Signals own local UI state; RxJS owns async state.** Table filters,
  selected-Pokémon id, and the team-builder's chip list are `signal()`s.
  `toSignal()` bridges the RxJS `view$`/`state$` streams into templates. The
  detail panel uses `toObservable()` on its `pokemonId` input piped through
  `switchMap` back into a signal, so changing the selected row (or clicking
  Retry) re-triggers exactly one fetch. `effect()` persists the selected
  team id to `localStorage` in `TeamsPage`.
- **Resilience is centralized**, not duplicated per call site:
  `GraphqlClientService` wraps every request with a timeout and a fixed
  retry count before normalizing GraphQL `errors[]` into a thrown `Error`
  the stores catch and turn into `AsyncState.error`.
- **Radar chart is a small hand-rolled SVG component** (`computed()` maps
  the six stats to polygon points) rather than pulling in a charting
  library, to avoid version-compat risk against Angular 18's peer deps for
  a single visual.

## What I'd improve with more time

- **Radar chart transition:** the polygon's `points` attribute swap on
  Pokémon change is currently a hard cut plus a fade-in keyframe, not a true
  point-by-point tween (SVG `points` isn't natively CSS-transitionable). A
  follow-up would interpolate the six vertices per frame with a small
  `requestAnimationFrame` loop, or swap to the CDK's animation utilities.
- **PokéAPI search** currently filters the pre-loaded Gen-1 cache (151
  Pokémon) client-side rather than querying the API's `_ilike` filter live —
  fine at this scale, but a "load more" / virtualized fetch would be needed
  to browse beyond Gen 1.
- **Optimistic team creation ordering:** if two creates are in flight at
  once and the first fails while the second succeeds, the rollback logic
  restores the pre-first-create snapshot, which would also discard the
  second team's optimistic entry until its own response lands. Fine for a
  single-user demo; a production version would key rollbacks by temp id
  instead of restoring a whole-list snapshot.
- **Bonus features** (virtual scroll, drag-and-drop, type-highlight
  directive) were intentionally left out to keep every required UI state
  and the RxJS/Signals requirements solid within the time box, per the
  task's own guidance that a broken bonus costs more than a missing one.
- **E2E coverage:** only unit tests are included (store, selectors,
  validator). A Playwright smoke test for the "throttle/cut network → see
  error state → retry" flow called out in the task would close the loop.

## Requirements checklist

- [x] Paginated Pokémon list with types, stats, sprites (PokéAPI)
- [x] Single Pokémon detail by id (stats + abilities)
- [x] Teams: fetch / create / delete against the local mock server
- [x] Retry-with-delay resilience on PokéAPI calls; every call surfaces
      errors to the UI
- [x] Custom `BehaviorSubject` store (no NgRx/Akita/NgXS) + derived
      selectors (`map`, `distinctUntilChanged`, `combineLatest`)
- [x] Search: `debounceTime(300)` → `distinctUntilChanged()` → `switchMap`
- [x] Optimistic team create with rollback + error toast
- [x] `shareReplay(1)` on multi-subscriber derived streams
- [x] No subscription leaks — `toSignal`/`toObservable`/async patterns, no
      manual `subscribe()` left un-managed in components
- [x] Signals: `signal()`, `computed()`, `effect()` (localStorage
      persistence), `toSignal()`, `input()`/`output()` everywhere
- [x] All components standalone, `OnPush`, `inject()`
- [x] Sortable, filterable, paginated Pokédex table; detail panel with
      animated radar chart
- [x] Reactive team-builder form: required/length/async-unique name,
      autocomplete chips with min 1 / max 6, dirty/touched-gated errors
- [x] JSDoc on public store/service methods; Conventional Commits
- [x] Minimum 3 unit tests (store rollback, selector, validator)
