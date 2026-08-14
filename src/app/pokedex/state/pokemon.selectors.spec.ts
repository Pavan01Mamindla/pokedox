import { TestBed } from '@angular/core/testing';
import { BehaviorSubject, firstValueFrom } from 'rxjs';
import { filter, take } from 'rxjs/operators';
import { PokemonSelectors } from './pokemon.selectors';
import { PokemonStore } from './pokemon.store';
import { Pokemon } from '../models/pokemon.model';
import { AsyncState, asyncSuccess } from '../../common/models/async-state.model';

function makePokemon(id: number, name: string, types: string[], hp: number): Pokemon {
  return {
    id,
    name,
    height: 10,
    weight: 10,
    types,
    stats: [
      { name: 'hp', baseStat: hp },
      { name: 'attack', baseStat: 50 },
      { name: 'defense', baseStat: 50 },
      { name: 'special-attack', baseStat: 50 },
      { name: 'special-defense', baseStat: 50 },
      { name: 'speed', baseStat: 50 },
    ],
    spriteUrl: null,
    abilities: null,
  };
}

describe('PokemonSelectors', () => {
  let selectors: PokemonSelectors;
  let listState$: BehaviorSubject<AsyncState<Pokemon[]>>;

  const pool: Pokemon[] = [
    makePokemon(1, 'bulbasaur', ['grass', 'poison'], 45),
    makePokemon(4, 'charmander', ['fire'], 39),
    makePokemon(7, 'squirtle', ['water'], 44),
    makePokemon(25, 'pikachu', ['electric'], 35),
  ];

  beforeEach(() => {
    listState$ = new BehaviorSubject<AsyncState<Pokemon[]>>(asyncSuccess(pool));

    TestBed.configureTestingModule({
      providers: [
        PokemonSelectors,
        { provide: PokemonStore, useValue: { listState$ } },
      ],
    });

    selectors = TestBed.inject(PokemonSelectors);
  });

  it('filters the view by search term (case-insensitive, debounced)', async () => {
    selectors.setFilters({ search: 'char' });

    const view = await firstValueFrom(
      selectors.view$.pipe(
        filter((v) => v.status === 'success' && v.pageItems.every((p) => p.name.includes('char'))),
        take(1),
      ),
    );

    expect(view.pageItems.length).toBe(1);
    expect(view.pageItems[0].name).toBe('charmander');
  });

  it('filters the view by selected type', async () => {
    selectors.setFilters({ type: 'water' });

    const view = await firstValueFrom(
      selectors.view$.pipe(
        filter((v) => v.status === 'success' && v.pageItems.length === 1),
        take(1),
      ),
    );

    expect(view.pageItems[0].name).toBe('squirtle');
  });

  it('sorts the view by base HP descending', async () => {
    selectors.setFilters({ sortField: 'hp', sortDirection: 'desc' });

    const view = await firstValueFrom(
      selectors.view$.pipe(
        filter((v) => v.status === 'success' && v.pageItems.length === pool.length),
        take(1),
      ),
    );

    expect(view.pageItems.map((p) => p.name)).toEqual(['bulbasaur', 'squirtle', 'charmander', 'pikachu']);
  });

  it('paginates the view according to page and pageSize', async () => {
    selectors.setFilters({ pageSize: 2, sortField: 'name', sortDirection: 'asc' });

    const page1 = await firstValueFrom(
      selectors.view$.pipe(
        filter((v) => v.status === 'success' && v.pageItems.length === 2),
        take(1),
      ),
    );

    expect(page1.totalPages).toBe(2);
    expect(page1.pageItems.map((p) => p.name)).toEqual(['bulbasaur', 'charmander']);
  });
});
