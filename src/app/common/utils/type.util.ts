/** Base stat keys as returned by pokemon_v2_pokemonstats. */
export type StatName = 'hp' | 'attack' | 'defense' | 'special-attack' | 'special-defense' | 'speed';

export function isStatName(value: string): value is StatName {
  return ['hp', 'attack', 'defense', 'special-attack', 'special-defense', 'speed'].includes(value);
}

/** Type guard for non-null values, handy inside RxJS filter(). */
export function isNotNull<T>(value: T | null | undefined): value is T {
  return value !== null && value !== undefined;
}
