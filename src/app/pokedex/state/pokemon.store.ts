import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { catchError, map, shareReplay, switchMap, tap } from 'rxjs/operators';
import { PokemonApiService } from '../services/pokemon-api.service';
import { Pokemon, PokemonAbility } from '../models/pokemon.model';
import { AsyncState, asyncError, asyncLoading, asyncSuccess } from '../../common/models/async-state.model';

/** How many Pokémon to load into the browsable cache on init (Gen 1). */
const BROWSE_LIMIT = 151;

/**
 * BehaviorSubject-backed store caching fetched Pokémon for the whole app.
 * Pokedex table, detail panel, and team-builder autocomplete all read from
 * the same cache so a Pokémon is only ever fetched once.
 */
@Injectable({ providedIn: 'root' })
export class PokemonStore {
  private readonly api = inject(PokemonApiService);

  private readonly _listState$ = new BehaviorSubject<AsyncState<Pokemon[]>>({
    status: 'idle',
    data: null,
    error: null,
  });

  /** In-memory cache of every Pokémon fetched so far, keyed by id. */
  private readonly cache = new Map<number, Pokemon>();

  /** Public read-only stream of the browse-list async state. */
  readonly listState$: Observable<AsyncState<Pokemon[]>> = this._listState$.asObservable().pipe(shareReplay(1));

  /** Loads (or reloads) the base browsable Pokémon set. Safe to call for retry. */
  loadInitial(): void {
    this._listState$.next(asyncLoading(this._listState$.value.data));
    this.api.getPokemonList$(BROWSE_LIMIT, 0).subscribe({
      next: (pokemon) => {
        pokemon.forEach((p) => this.cache.set(p.id, p));
        this._listState$.next(asyncSuccess(pokemon));
      },
      error: (err: unknown) => {
        this._listState$.next(asyncError(this.formatError(err), this._listState$.value.data));
      },
    });
  }

  /** Retry hook for the error-state Retry button. */
  retry(): void {
    this.loadInitial();
  }

  /**
   * Fetches a single Pokémon (with abilities) by id, serving from cache
   * when possible. Used by the detail panel and team chips.
   */
  getPokemonDetail$(id: number): Observable<AsyncState<Pokemon>> {
    const cached = this.cache.get(id);
    if (cached?.abilities) {
      return of(asyncSuccess(cached));
    }

    return of(null).pipe(
      switchMap(() => this.api.getPokemonById$(id)),
      switchMap((pokemon) => {
        if (!pokemon) {
          throw new Error(`Pokémon #${id} was not found.`);
        }
        return this.api.getAbilities$(id).pipe(
          map((abilities: PokemonAbility[]) => ({ ...pokemon, abilities })),
        );
      }),
      tap((pokemon) => this.cache.set(pokemon.id, pokemon)),
      map((pokemon) => asyncSuccess(pokemon)),
      catchError((err: unknown) => of(asyncError<Pokemon>(this.formatError(err)))),
    );
  }

  /** Synchronous cache lookup — used by the team autocomplete to avoid refetching. */
  getCachedById(id: number): Pokemon | undefined {
    return this.cache.get(id);
  }

  /** Returns every Pokémon currently cached (used as the autocomplete source). */
  getAllCached(): Pokemon[] {
    return Array.from(this.cache.values()).sort((a, b) => a.id - b.id);
  }

  private formatError(err: unknown): string {
    if (err instanceof Error) return err.message;
    return 'Failed to reach the Pokémon API. Please check your connection and retry.';
  }
}
