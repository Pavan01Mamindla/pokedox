import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { shareReplay } from 'rxjs/operators';
import { TeamApiService } from '../services/team-api.service';
import { CreateTeamInput, Team } from '../models/team.model';
import { AsyncState, asyncError, asyncLoading, asyncSuccess } from '../../common/models/async-state.model';
import { ToastService } from '../../common/components/toast/toast.service';

let tempIdCounter = -1;

/**
 * BehaviorSubject-based store for teams. Create uses an optimistic-update
 * flow: the new team is shown immediately with a temporary negative id,
 * then replaced with the server record on success, or rolled back (removed
 * + toast) on failure. Delete follows the same optimistic/rollback shape.
 */
@Injectable({ providedIn: 'root' })
export class TeamStore {
  private readonly api = inject(TeamApiService);
  private readonly toast = inject(ToastService);

  private readonly _state$ = new BehaviorSubject<AsyncState<Team[]>>({
    status: 'idle',
    data: null,
    error: null,
  });

  readonly state$: Observable<AsyncState<Team[]>> = this._state$.asObservable().pipe(shareReplay(1));

  loadTeams(): void {
    this._state$.next(asyncLoading(this._state$.value.data));
    this.api.getTeams$().subscribe({
      next: (teams) => this._state$.next(asyncSuccess(teams)),
      error: (err: unknown) => this._state$.next(asyncError(this.formatError(err), this._state$.value.data)),
    });
  }

  retry(): void {
    this.loadTeams();
  }

  /**
   * Optimistically inserts the new team at the top of the list, then
   * confirms against the server. On failure, the optimistic entry is
   * rolled back and an error toast is shown.
   */
  createTeam(input: CreateTeamInput): void {
    const optimisticTeam: Team = {
      id: tempIdCounter--,
      trainerId: input.trainerId,
      name: input.name,
      pokemonIds: input.pokemonIds,
      createdAt: new Date().toISOString(),
    };

    const before = this._state$.value.data ?? [];
    this._state$.next(asyncSuccess([optimisticTeam, ...before]));

    this.api.createTeam$(input).subscribe({
      next: (savedTeam) => {
        const current = this._state$.value.data ?? [];
        this._state$.next(asyncSuccess(current.map((t) => (t.id === optimisticTeam.id ? savedTeam : t))));
        this.toast.show(`Team "${savedTeam.name}" created.`, 'success');
      },
      error: (err: unknown) => {
        // Rollback: remove the optimistic entry, restore prior list.
        this._state$.next(asyncSuccess(before));
        this.toast.show(`Couldn't create team: ${this.formatError(err)}`, 'error');
      },
    });
  }

  /** Optimistically removes a team, restoring it on failure. */
  deleteTeam(id: number): void {
    const before = this._state$.value.data ?? [];
    const removed = before.find((t) => t.id === id);
    this._state$.next(asyncSuccess(before.filter((t) => t.id !== id)));

    this.api.deleteTeam$(id).subscribe({
      next: () => {
        this.toast.show(removed ? `Team "${removed.name}" deleted.` : 'Team deleted.', 'success');
      },
      error: (err: unknown) => {
        this._state$.next(asyncSuccess(before));
        this.toast.show(`Couldn't delete team: ${this.formatError(err)}`, 'error');
      },
    });
  }

  private formatError(err: unknown): string {
    if (err instanceof Error) return err.message;
    return 'Request to the mock server failed.';
  }
}
