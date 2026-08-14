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
    { id: 1, trainerId: 1, name: 'Kanto Starters', pokemonIds: [1, 4, 7], createdAt: '2024-01-01T00:00:00Z' },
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
        { provide: TeamApiService, useValue: apiSpy },
        { provide: ToastService, useValue: toastSpy },
      ],
    });

    store = TestBed.inject(TeamStore);
  });

  it('loads teams into state$ on success', (done) => {
    apiSpy.getTeams$.and.returnValue(of(existingTeams));

    store.state$.subscribe((state) => {
      if (state.status === 'success') {
        expect(state.data).toEqual(existingTeams);
        done();
      }
    });

    store.loadTeams();
  });

  it('optimistically adds a team immediately, then confirms with the server result', (done) => {
    apiSpy.getTeams$.and.returnValue(of(existingTeams));
    const savedTeam: Team = { id: 99, trainerId: 1, name: 'Bug Catchers', pokemonIds: [10, 13], createdAt: 'now' };
    apiSpy.createTeam$.and.returnValue(of(savedTeam));

    store.loadTeams();

    let seenOptimistic = false;
    store.state$.subscribe((state) => {
      if (state.status !== 'success' || !state.data) return;

      if (!seenOptimistic && state.data.length === 2) {
        seenOptimistic = true;
        // Optimistic entry should appear immediately with a temporary (negative) id.
        expect(state.data[0].name).toBe('Bug Catchers');
        expect(state.data[0].id).toBeLessThan(0);
      } else if (seenOptimistic && state.data.some((t) => t.id === 99)) {
        // Confirmed entry replaces the optimistic one with the real server id.
        expect(state.data.find((t) => t.name === 'Bug Catchers')?.id).toBe(99);
        done();
      }
    });

    store.createTeam({ trainerId: 1, name: 'Bug Catchers', pokemonIds: [10, 13] });
  });

  it('rolls back the optimistic team and shows an error toast when creation fails', (done) => {
    apiSpy.getTeams$.and.returnValue(of(existingTeams));
    apiSpy.createTeam$.and.returnValue(throwError(() => new Error('network down')));

    store.loadTeams();

    const emittedLengths: number[] = [];
    store.state$.subscribe((state) => {
      if (state.status !== 'success' || !state.data) return;
      emittedLengths.push(state.data.length);

      // Sequence: [1] initial load, [2] optimistic insert, [1] rollback.
      if (emittedLengths.length === 3) {
        expect(emittedLengths).toEqual([1, 2, 1]);
        expect(state.data).toEqual(existingTeams);
        expect(toastSpy.show).toHaveBeenCalled();
        expect(toastSpy.show.calls.mostRecent().args[1]).toBe('error');
        done();
      }
    });

    store.createTeam({ trainerId: 1, name: 'Doomed Team', pokemonIds: [1] });
  });
});
