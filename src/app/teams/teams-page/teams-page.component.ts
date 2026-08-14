import { ChangeDetectionStrategy, Component, OnInit, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { TeamStore } from '../state/team.store';
import { PokemonStore } from '../../pokedex/state/pokemon.store';
import { TeamFormComponent } from '../components/team-form/team-form.component';
import { TeamCardComponent } from '../components/team-card/team-card.component';
import { EmptyStateComponent } from '../../common/components/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../common/components/error-state/error-state.component';
import { SkeletonBlockComponent } from '../../common/components/skeleton/skeleton-block.component';

const SELECTED_TEAM_STORAGE_KEY = 'mini-pokedex.selectedTeamId';

/**
 * Teams route: team-builder form + list of existing teams. The currently
 * selected/highlighted team id is a signal persisted to localStorage via
 * effect(), and restored on init.
 */
@Component({
  selector: 'app-teams-page',
  standalone: true,
  imports: [TeamFormComponent, TeamCardComponent, EmptyStateComponent, ErrorStateComponent, SkeletonBlockComponent],
  templateUrl: './teams-page.component.html',
  styleUrl: './teams-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeamsPage implements OnInit {
  protected readonly teamStore = inject(TeamStore);
  protected readonly pokemonStore = inject(PokemonStore);

  protected readonly selectedTeamId = signal<number | null>(this.readPersistedSelection());

  protected readonly state = toSignal(this.teamStore.state$, {
    initialValue: { status: 'idle' as const, data: null, error: null },
  });

  protected readonly skeletonCards = Array.from({ length: 3 });

  constructor() {
    // Persist the selected team id to localStorage whenever it changes.
    effect(() => {
      const id = this.selectedTeamId();
      if (id === null) {
        localStorage.removeItem(SELECTED_TEAM_STORAGE_KEY);
      } else {
        localStorage.setItem(SELECTED_TEAM_STORAGE_KEY, String(id));
      }
    });
  }

  ngOnInit(): void {
    // Pre-warm the Pokémon cache so team rosters can render sprites/types
    // without each card issuing its own request.
    this.pokemonStore.loadInitial();
    this.teamStore.loadTeams();
  }

  onSelect(id: number): void {
    this.selectedTeamId.set(this.selectedTeamId() === id ? null : id);
  }

  onDelete(id: number): void {
    this.teamStore.deleteTeam(id);
    if (this.selectedTeamId() === id) {
      this.selectedTeamId.set(null);
    }
  }

  onRetry(): void {
    this.teamStore.retry();
  }

  private readPersistedSelection(): number | null {
    const raw = localStorage.getItem(SELECTED_TEAM_STORAGE_KEY);
    return raw ? Number(raw) : null;
  }
}
