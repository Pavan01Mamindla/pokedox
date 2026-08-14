import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { GraphqlClientService } from '../../core/graphql/graphql-client.service';
import { POKEAPI_GRAPHQL_ENDPOINT, POKEAPI_RETRY_COUNT, POKEAPI_RETRY_DELAY_MS } from '../../common/constants/api.constants';
import { Pokemon, PokemonAbility } from '../models/pokemon.model';
import { isStatName } from '../../common/utils/type.util';

interface RawPokemon {
  id: number;
  name: string;
  height: number;
  weight: number;
  pokemon_v2_pokemontypes: { pokemon_v2_type: { name: string } }[];
  pokemon_v2_pokemonstats: { base_stat: number; pokemon_v2_stat: { name: string } }[];
  pokemon_v2_pokemonsprites: { sprites: string | { front_default?: string } }[];
}

interface GetPokemonResponse {
  pokemon_v2_pokemon: RawPokemon[];
}

interface RawAbilityEntry {
  pokemon_v2_ability: {
    name: string;
    pokemon_v2_abilityeffecttexts: { short_effect: string }[];
  };
  is_hidden: boolean;
}

interface GetAbilitiesResponse {
  pokemon_v2_pokemonability: RawAbilityEntry[];
}

const GET_POKEMON_QUERY = /* GraphQL */ `
  query GetPokemon($limit: Int, $offset: Int, $where: pokemon_v2_pokemon_bool_exp) {
    pokemon_v2_pokemon(limit: $limit, offset: $offset, where: $where, order_by: { id: asc }) {
      id
      name
      height
      weight
      pokemon_v2_pokemontypes {
        pokemon_v2_type {
          name
        }
      }
      pokemon_v2_pokemonstats {
        base_stat
        pokemon_v2_stat {
          name
        }
      }
      pokemon_v2_pokemonsprites {
        sprites
      }
    }
  }
`;

const GET_ABILITIES_QUERY = /* GraphQL */ `
  query GetAbilities($pokemonId: Int) {
    pokemon_v2_pokemonability(where: { pokemon_id: { _eq: $pokemonId } }) {
      pokemon_v2_ability {
        name
        pokemon_v2_abilityeffecttexts(where: { language_id: { _eq: 9 } }) {
          short_effect
        }
      }
      is_hidden
    }
  }
`;

/**
 * Public PokéAPI GraphQL client. Handles query execution + response
 * normalization into our internal `Pokemon` model. Retry/timeout
 * resilience is delegated to GraphqlClientService.
 */
@Injectable({ providedIn: 'root' })
export class PokemonApiService {
  private readonly graphql = inject(GraphqlClientService);

  /** Fetches a page of Pokémon, optionally filtered by name substring. */
  getPokemonList$(limit: number, offset: number, nameSearch?: string): Observable<Pokemon[]> {
    const where = nameSearch ? { name: { _ilike: `%${nameSearch}%` } } : undefined;
    return this.graphql
      .request<GetPokemonResponse>(
        POKEAPI_GRAPHQL_ENDPOINT,
        GET_POKEMON_QUERY,
        { limit, offset, where },
        { retryCount: POKEAPI_RETRY_COUNT, retryDelayMs: POKEAPI_RETRY_DELAY_MS },
      )
      .pipe(map((res) => res.pokemon_v2_pokemon.map(mapRawPokemon)));
  }

  /** Fetches a single Pokémon by numeric id. */
  getPokemonById$(id: number): Observable<Pokemon | null> {
    return this.graphql
      .request<GetPokemonResponse>(
        POKEAPI_GRAPHQL_ENDPOINT,
        GET_POKEMON_QUERY,
        { limit: 1, offset: 0, where: { id: { _eq: id } } },
        { retryCount: POKEAPI_RETRY_COUNT, retryDelayMs: POKEAPI_RETRY_DELAY_MS },
      )
      .pipe(map((res) => (res.pokemon_v2_pokemon[0] ? mapRawPokemon(res.pokemon_v2_pokemon[0]) : null)));
  }

  /** Fetches abilities (with hidden flag + short effect text) for one Pokémon. */
  getAbilities$(pokemonId: number): Observable<PokemonAbility[]> {
    return this.graphql
      .request<GetAbilitiesResponse>(
        POKEAPI_GRAPHQL_ENDPOINT,
        GET_ABILITIES_QUERY,
        { pokemonId },
        { retryCount: POKEAPI_RETRY_COUNT, retryDelayMs: POKEAPI_RETRY_DELAY_MS },
      )
      .pipe(
        map((res) =>
          res.pokemon_v2_pokemonability.map((entry) => ({
            name: entry.pokemon_v2_ability.name,
            isHidden: entry.is_hidden,
            shortEffect: entry.pokemon_v2_ability.pokemon_v2_abilityeffecttexts[0]?.short_effect ?? null,
          })),
        ),
      );
  }
}

function mapRawPokemon(raw: RawPokemon): Pokemon {
  const spriteEntry = raw.pokemon_v2_pokemonsprites[0]?.sprites;
  let spriteUrl: string | null = null;
  if (spriteEntry) {
    try {
      const parsed = typeof spriteEntry === 'string' ? JSON.parse(spriteEntry) : spriteEntry;
      spriteUrl = parsed?.front_default ?? null;
    } catch {
      spriteUrl = null;
    }
  }

  return {
    id: raw.id,
    name: raw.name,
    height: raw.height,
    weight: raw.weight,
    types: raw.pokemon_v2_pokemontypes.map((t) => t.pokemon_v2_type.name),
    stats: raw.pokemon_v2_pokemonstats
      .filter((s) => isStatName(s.pokemon_v2_stat.name))
      .map((s) => ({ name: s.pokemon_v2_stat.name as Pokemon['stats'][number]['name'], baseStat: s.base_stat })),
    spriteUrl,
    abilities: null,
  };
}
