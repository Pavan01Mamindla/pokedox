import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { GraphqlClientService } from '../../core/graphql/graphql-client.service';
import { MOCK_GRAPHQL_ENDPOINT } from '../../common/constants/api.constants';
import { CreateTeamInput, Team } from '../models/team.model';

interface RawTeam {
  id: number;
  trainer_id: number;
  name: string;
  pokemon_ids: number[];
  created_at: string;
}

interface AllTeamsResponse {
  allTeams: RawTeam[];
}

interface CreateTeamResponse {
  createTeam: RawTeam;
}

interface DeleteTeamResponse {
  deleteTeam: { id: number };
}

const ALL_TEAMS_QUERY = /* GraphQL */ `
  query AllTeams {
    allTeams(sortField: "created_at", sortOrder: "DESC") {
      id
      trainer_id
      name
      pokemon_ids
      created_at
    }
  }
`;

const CREATE_TEAM_MUTATION = /* GraphQL */ `
  mutation CreateTeam($name: String!, $trainer_id: Int!, $pokemon_ids: [Int!]!, $created_at: String!) {
    createTeam(name: $name, trainer_id: $trainer_id, pokemon_ids: $pokemon_ids, created_at: $created_at) {
      id
      trainer_id
      name
      pokemon_ids
      created_at
    }
  }
`;

const DELETE_TEAM_MUTATION = /* GraphQL */ `
  mutation DeleteTeam($id: ID!) {
    deleteTeam(id: $id) {
      id
    }
  }
`;

/**
 * Client for the local json-graphql-server mock (queries + mutations on
 * the `teams` resource). Run via `npm run mock-server` (see README).
 */
@Injectable({ providedIn: 'root' })
export class TeamApiService {
  private readonly graphql = inject(GraphqlClientService);

  getTeams$(): Observable<Team[]> {
    return this.graphql
      .request<AllTeamsResponse>(MOCK_GRAPHQL_ENDPOINT, ALL_TEAMS_QUERY, {}, { retryCount: 0 })
      .pipe(map((res) => res.allTeams.map(mapRawTeam)));
  }

  createTeam$(input: CreateTeamInput): Observable<Team> {
    return this.graphql
      .request<CreateTeamResponse>(
        MOCK_GRAPHQL_ENDPOINT,
        CREATE_TEAM_MUTATION,
        {
          name: input.name,
          trainer_id: input.trainerId,
          pokemon_ids: input.pokemonIds,
          created_at: new Date().toISOString(),
        },
        { retryCount: 0 },
      )
      .pipe(map((res) => mapRawTeam(res.createTeam)));
  }

  deleteTeam$(id: number): Observable<number> {
    return this.graphql
      .request<DeleteTeamResponse>(MOCK_GRAPHQL_ENDPOINT, DELETE_TEAM_MUTATION, { id }, { retryCount: 0 })
      .pipe(map((res) => res.deleteTeam.id));
  }

  /** Checks whether a team name is already taken (used by the async validator). */
  isNameTaken$(name: string, excludeId?: number): Observable<boolean> {
    return this.getTeams$().pipe(
      map((teams) =>
        teams.some((t) => t.name.trim().toLowerCase() === name.trim().toLowerCase() && t.id !== excludeId),
      ),
    );
  }
}

function mapRawTeam(raw: RawTeam): Team {
  return {
    id: raw.id,
    trainerId: raw.trainer_id,
    name: raw.name,
    pokemonIds: raw.pokemon_ids,
    createdAt: raw.created_at,
  };
}
