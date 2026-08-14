/** GraphQL endpoints used across the app. */
export const POKEAPI_GRAPHQL_ENDPOINT = 'https://beta.pokeapi.co/graphql/v1beta';
export const MOCK_GRAPHQL_ENDPOINT = 'http://localhost:4000';

/** Retry/resilience defaults for PokéAPI calls. */
export const POKEAPI_RETRY_COUNT = 2;
export const POKEAPI_RETRY_DELAY_MS = 800;

/** Pagination defaults for the Pokédex table. */
export const PAGE_SIZE_OPTIONS = [10, 25, 50] as const;
export const DEFAULT_PAGE_SIZE = 10;

/** Search/autocomplete debounce. */
export const SEARCH_DEBOUNCE_MS = 300;

/** Team builder constraints. */
export const TEAM_NAME_MIN_LENGTH = 3;
export const TEAM_NAME_MAX_LENGTH = 30;
export const TEAM_MIN_POKEMON = 1;
export const TEAM_MAX_POKEMON = 6;
