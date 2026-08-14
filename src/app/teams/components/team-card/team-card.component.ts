import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { PokemonStore } from '../../../pokedex/state/pokemon.store';
import { Team } from '../../models/team.model';
import { totalBaseStat } from '../../../pokedex/models/pokemon.model';
import { TypeBadgeComponent } from '../../../pokedex/components/type-badge/type-badge.component';

/**
 * Renders one team: its roster (resolved from the shared Pokémon cache),
 * a computed type-distribution breakdown, and the team's combined base
 * stat total. Both derived values use computed() per the Signals
 * requirement (task 3).
 */
@Component({
  selector: 'app-team-card',
  standalone: true,
  imports: [TypeBadgeComponent],
  templateUrl: './team-card.component.html',
  styleUrl: './team-card.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeamCardComponent {
  private readonly pokemonStore = inject(PokemonStore);

  readonly team = input.required<Team>();
  readonly isSelected = input(false);
  readonly deleteTeam = output<number>();
  readonly select = output<number>();

  protected readonly roster = computed(() =>
    this.team()
      .pokemonIds.map((id) => this.pokemonStore.getCachedById(id))
      .filter((p): p is NonNullable<typeof p> => !!p),
  );

  /** Count of each type present across the whole roster. */
  protected readonly typeDistribution = computed(() => {
    const counts = new Map<string, number>();
    for (const pokemon of this.roster()) {
      for (const type of pokemon.types) {
        counts.set(type, (counts.get(type) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .map(([type, count]) => ({ type, count }))
      .sort((a, b) => b.count - a.count);
  });

  protected readonly totalStats = computed(() => this.roster().reduce((sum, p) => sum + totalBaseStat(p), 0));

  onDelete(): void {
    this.deleteTeam.emit(this.team().id);
  }

  onSelect(): void {
    this.select.emit(this.team().id);
  }
}
