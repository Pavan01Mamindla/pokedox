import { StatName } from '../../common/utils/type.util';

export interface PokemonStat {
  name: StatName;
  baseStat: number;
}

export interface PokemonAbility {
  name: string;
  isHidden: boolean;
  shortEffect: string | null;
}

export interface Pokemon {
  id: number;
  name: string;
  height: number;
  weight: number;
  types: string[];
  stats: PokemonStat[];
  spriteUrl: string | null;
  /** Populated lazily via GetAbilities; null until fetched. */
  abilities: PokemonAbility[] | null;
}

/** Sum of all six base stats — used for the table "total" column. */
export function totalBaseStat(pokemon: Pokemon): number {
  return pokemon.stats.reduce((sum, stat) => sum + stat.baseStat, 0);
}

export function statValue(pokemon: Pokemon, name: StatName): number {
  return pokemon.stats.find((s) => s.name === name)?.baseStat ?? 0;
}
