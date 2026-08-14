import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { combineLatest, of, switchMap } from 'rxjs';
import { PokemonStore } from '../../state/pokemon.store';
import { Pokemon, totalBaseStat } from '../../models/pokemon.model';
import { ErrorStateComponent } from '../../../common/components/error-state/error-state.component';
import { SkeletonBlockComponent } from '../../../common/components/skeleton/skeleton-block.component';
import { TypeBadgeComponent } from '../type-badge/type-badge.component';
import { StatRadarChartComponent } from '../stat-radar-chart/stat-radar-chart.component';
import { AsyncState, asyncIdle } from '../../../common/models/async-state.model';

/**
 * Slide-in detail panel for a single Pokémon: full stats, abilities, and an
 * animated radar chart. Driven entirely by the `pokemonId` signal input —
 * changing it (or bumping the retry counter) re-triggers the fetch via
 * toObservable + switchMap.
 */
@Component({
  selector: 'app-pokemon-detail-panel',
  standalone: true,
  imports: [ErrorStateComponent, SkeletonBlockComponent, TypeBadgeComponent, StatRadarChartComponent],
  templateUrl: './pokemon-detail-panel.component.html',
  styleUrl: './pokemon-detail-panel.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PokemonDetailPanelComponent {
  private readonly store = inject(PokemonStore);

  readonly pokemonId = input<number | null>(null);
  readonly closed = output<void>();

  private readonly retryTick = signal(0);
  private readonly pokemonId$ = toObservable(this.pokemonId);
  private readonly retryTick$ = toObservable(this.retryTick);

  protected readonly state = toSignal(
    combineLatest([this.pokemonId$, this.retryTick$]).pipe(
      switchMap(([id]) =>
        id === null
          ? of<AsyncState<Pokemon>>(asyncIdle<Pokemon>())
          : this.store.getPokemonDetail$(id),
      ),
    ),
    { initialValue: asyncIdle<Pokemon>() },
  );
  

  protected readonly totalStat = computed(() => {
    const pokemon = this.state().data;
    return pokemon ? totalBaseStat(pokemon) : 0;
  });

  onClose(): void {
    this.closed.emit();
  }

  onRetry(): void {
    this.retryTick.update((n) => n + 1);
  }
}
