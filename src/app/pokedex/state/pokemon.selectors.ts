import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable, combineLatest, of } from 'rxjs';
import { debounceTime, distinctUntilChanged, map, shareReplay, switchMap } from 'rxjs/operators';
import { PokemonStore } from './pokemon.store';
import { Pokemon, statValue, totalBaseStat } from '../models/pokemon.model';
import { AsyncState } from '../../common/models/async-state.model';
import { StatName } from '../../common/utils/type.util';
import { SEARCH_DEBOUNCE_MS } from '../../common/constants/api.constants';

export type SortField = 'name' | 'total' | StatName;
export type SortDirection = 'asc' | 'desc';

export interface PokedexFilters {
  search: string;
  type: string | null;
  sortField: SortField;
  sortDirection: SortDirection;
  page: number;
  pageSize: number;
}

export const DEFAULT_FILTERS: PokedexFilters = {
  search: '',
  type: null,
  sortField: 'name',
  sortDirection: 'asc',
  page: 1,
  pageSize: 10,
};

export interface PokedexView {
  status: AsyncState<Pokemon[]>['status'];
  error: string | null;
  pageItems: Pokemon[];
  totalCount: number;
  totalPages: number;
}

/**
 * Derived, memoized streams for the Pokédex table: text search + type
 * filter -> sort -> client-side pagination. Filters live in a single
 * BehaviorSubject so every derived stream stays in sync from one source
 * of truth.
 */
@Injectable({ providedIn: 'root' })
export class PokemonSelectors {
  private readonly store = inject(PokemonStore);

  private readonly _filters$ = new BehaviorSubject<PokedexFilters>(DEFAULT_FILTERS);
  readonly filters$: Observable<PokedexFilters> = this._filters$.asObservable();

  setFilters(patch: Partial<PokedexFilters>): void {
    const next = { ...this._filters$.value, ...patch };
    // Any filter/sort change other than page itself resets pagination to page 1.
    if (!('page' in patch)) {
      next.page = 1;
    }
    this._filters$.next(next);
  }

  get currentFilters(): PokedexFilters {
    return this._filters$.value;
  }

  /** debounceTime -> distinctUntilChanged -> switchMap search pipeline. */
  private readonly debouncedSearch$: Observable<string> = this._filters$.pipe(
    map((f) => f.search),
    debounceTime(SEARCH_DEBOUNCE_MS),
    distinctUntilChanged(),
    switchMap((term) => of(term.trim().toLowerCase())),
  );

  private readonly filteredPokemon$: Observable<AsyncState<Pokemon[]>> = combineLatest([
    this.store.listState$,
    this.debouncedSearch$,
    this._filters$.pipe(map((f) => f.type), distinctUntilChanged()),
  ]).pipe(
    map(([state, search, type]) => {
      const list = state.data ?? [];
      const filtered = list.filter(
        (p) => (!search || p.name.toLowerCase().includes(search)) && (!type || p.types.includes(type)),
      );
      return { ...state, data: filtered };
    }),
    shareReplay(1),
  );

  private readonly sortedPokemon$: Observable<AsyncState<Pokemon[]>> = combineLatest([
    this.filteredPokemon$,
    this._filters$.pipe(
      map((f) => ({ field: f.sortField, direction: f.sortDirection })),
      distinctUntilChanged((a, b) => a.field === b.field && a.direction === b.direction),
    ),
  ]).pipe(
    map(([state, sort]) => {
      const list = [...(state.data ?? [])].sort((a, b) => {
        const aVal = sort.field === 'name' ? a.name : sort.field === 'total' ? totalBaseStat(a) : statValue(a, sort.field);
        const bVal = sort.field === 'name' ? b.name : sort.field === 'total' ? totalBaseStat(b) : statValue(b, sort.field);
        const cmp = typeof aVal === 'string' ? aVal.localeCompare(bVal as string) : (aVal as number) - (bVal as number);
        return sort.direction === 'asc' ? cmp : -cmp;
      });
      return { ...state, data: list };
    }),
    shareReplay(1),
  );

  /** Final view consumed by the table: sorted + paged + status/error passthrough. */
  readonly view$: Observable<PokedexView> = combineLatest([
    this.sortedPokemon$,
    this._filters$.pipe(map((f) => ({ page: f.page, pageSize: f.pageSize })), distinctUntilChanged((a, b) => a.page === b.page && a.pageSize === b.pageSize)),
  ]).pipe(
    map(([state, paging]) => {
      const list = state.data ?? [];
      const totalCount = list.length;
      const totalPages = Math.max(1, Math.ceil(totalCount / paging.pageSize));
      const start = (paging.page - 1) * paging.pageSize;
      return {
        status: state.status,
        error: state.error,
        pageItems: list.slice(start, start + paging.pageSize),
        totalCount,
        totalPages,
      };
    }),
    shareReplay(1),
  );
}
