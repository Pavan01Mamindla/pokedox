import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { TeamStore } from './team.store';
import { TeamApiService } from '../services/team-api.service';
import { ToastService } from '../../common/components/toast/toast.service';
import { Team } from '../models/team.model';

describe('TeamStore', () => {
  let store: TeamStore;
  let apiSpy: jasmine.SpyObj<TeamApiService>;
  let toastSpy: jasmine.SpyObj<ToastService>;

  const existingTeams: Team[] = [
    {
      id: 1,
      trainerId: 1,
      name: 'Kanto Starters',
      pokemonIds: [1, 4, 7],
      createdAt: '2024-01-01T00:00:00Z',
    },
  ];

  beforeEach(() => {
    apiSpy = jasmine.createSpyObj<TeamApiService>('TeamApiService', [
      'getTeams$',
      'createTeam$',
      'deleteTeam$',
      'isNameTaken$',
    ]);

    toastSpy = jasmine.createSpyObj<ToastService>('ToastService', ['show']);

    TestBed.configureTestingModule({
      providers: [
        TeamStore,
        {
          provide: TeamApiService,
          useValue: apiSpy,
        },
        {
          provide: ToastService,
          useValue: toastSpy,
        },
      ],
    });

    store = TestBed.inject(TeamStore);
  });

  it('loads teams into state$ on success', () => {
    apiSpy.getTeams$.and.returnValue(of(existingTeams));

    const states: any[] = [];

    store.state$.subscribe((state) => {
      states.push(state);
    });

    store.loadTeams();

    const finalState = states[states.length - 1];

    expect(finalState.status).toBe('success');
    expect(finalState.data).toEqual(existingTeams);
  });

  it('optimistically adds a team immediately, then confirms with the server result', () => {
    apiSpy.getTeams$.and.returnValue(of(existingTeams));

    const savedTeam: Team = {
      id: 99,
      trainerId: 1,
      name: 'Bug Catchers',
      pokemonIds: [10, 13],
      createdAt: 'now',
    };

    apiSpy.createTeam$.and.returnValue(of(savedTeam));

    const states: any[] = [];

    store.state$.subscribe((state) => {
      states.push(state);
    });

    // Load existing teams.
    store.loadTeams();

    // Create the new team.
    store.createTeam({
      trainerId: 1,
      name: 'Bug Catchers',
      pokemonIds: [10, 13],
    });

    const successStates = states.filter(
      (state) => state.status === 'success' && state.data
    );

    // Expected sequence:
    // 1. Existing teams
    // 2. Optimistic team
    // 3. Server-confirmed team
    expect(successStates.length).toBe(3);

    const initialState = successStates[0];
    const optimisticState = successStates[1];
    const confirmedState = successStates[2];

    // Initial state.
    expect(initialState.data).toEqual(existingTeams);

    // Optimistic state.
    expect(optimisticState.data.length).toBe(2);
    expect(optimisticState.data[0].name).toBe('Bug Catchers');
    expect(optimisticState.data[0].id).toBeLessThan(0);

    // Confirmed server state.
    expect(confirmedState.data.length).toBe(2);

    const confirmedTeam = confirmedState.data.find(
      (team: Team) => team.name === 'Bug Catchers'
    );

    expect(confirmedTeam).toBeDefined();
    expect(confirmedTeam?.id).toBe(99);

    // Success toast.
    expect(toastSpy.show).toHaveBeenCalledWith(
      'Team "Bug Catchers" created.',
      'success'
    );
  });

  it('rolls back the optimistic team and shows an error toast when creation fails', () => {
    apiSpy.getTeams$.and.returnValue(of(existingTeams));

    apiSpy.createTeam$.and.returnValue(
      throwError(() => new Error('network down'))
    );

    const states: any[] = [];

    store.state$.subscribe((state) => {
      states.push(state);
    });

    // Load existing teams.
    store.loadTeams();

    // Attempt to create a team.
    store.createTeam({
      trainerId: 1,
      name: 'Doomed Team',
      pokemonIds: [1],
    });

    const successStates = states.filter(
      (state) => state.status === 'success' && state.data
    );

    // Expected sequence:
    // 1. Initial teams
    // 2. Optimistic team
    // 3. Rollback to initial teams
    expect(successStates.length).toBe(3);

    expect(successStates[0].data).toEqual(existingTeams);

    // Optimistic team exists temporarily.
    expect(successStates[1].data.length).toBe(2);
    expect(successStates[1].data[0].name).toBe('Doomed Team');
    expect(successStates[1].data[0].id).toBeLessThan(0);

    // Rollback restores the original list.
    expect(successStates[2].data).toEqual(existingTeams);

    // Error toast must be shown.
    expect(toastSpy.show).toHaveBeenCalled();

    expect(toastSpy.show.calls.mostRecent().args[0]).toBe(
      "Couldn't create team: network down"
    );

    expect(toastSpy.show.calls.mostRecent().args[1]).toBe('error');
  });
});
