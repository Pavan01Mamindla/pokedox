import { ChangeDetectionStrategy, Component, OnInit, computed, inject, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { PokemonSelectors, SortField } from '../../state/pokemon.selectors';
import { PokemonStore } from '../../state/pokemon.store';
import { Pokemon, totalBaseStat, statValue } from '../../models/pokemon.model';
import { StatName } from '../../../common/utils/type.util';
import { EmptyStateComponent } from '../../../common/components/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../common/components/error-state/error-state.component';
import { SkeletonBlockComponent } from '../../../common/components/skeleton/skeleton-block.component';
import { TypeBadgeComponent } from '../type-badge/type-badge.component';
import { PAGE_SIZE_OPTIONS } from '../../../common/constants/api.constants';

const POKEMON_TYPES = [
  'normal', 'fire', 'water', 'electric', 'grass', 'ice', 'fighting', 'poison',
  'ground', 'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy',
];

/**
 * Main Pokédex table: sortable stat columns, debounced name search, type
 * filter, client-side pagination, and a row-click to open the detail panel.
 * Renders loading/empty/error/success per the UI-states requirement.
 */
@Component({
  selector: 'app-pokedex-table',
  standalone: true,
  imports: [CommonModule, FormsModule, EmptyStateComponent, ErrorStateComponent, SkeletonBlockComponent, TypeBadgeComponent],
  templateUrl: './pokedex-table.component.html',
  styleUrl: './pokedex-table.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PokedexTableComponent implements OnInit {
  private readonly store = inject(PokemonStore);
  protected readonly selectors = inject(PokemonSelectors);

  readonly rowSelected = output<Pokemon>();

  protected readonly types = POKEMON_TYPES;
  protected readonly pageSizeOptions = PAGE_SIZE_OPTIONS;

  protected readonly searchTerm = signal('');
  protected readonly typeFilter = signal<string | null>(null);

  protected readonly view = toSignal(this.selectors.view$, {
    initialValue: { status: 'idle' as const, error: null, pageItems: [], totalCount: 0, totalPages: 1 },
  });

  protected readonly skeletonRows = computed(() => Array.from({ length: 6 }));

  ngOnInit(): void {
    this.store.loadInitial();
  }

  onSearchChange(value: string): void {
    this.searchTerm.set(value);
    this.selectors.setFilters({ search: value });
  }

  onTypeChange(value: string): void {
    const type = value || null;
    this.typeFilter.set(type);
    this.selectors.setFilters({ type });
  }

  onSort(field: SortField): void {
    const current = this.selectors.currentFilters;
    const direction = current.sortField === field && current.sortDirection === 'asc' ? 'desc' : 'asc';
    this.selectors.setFilters({ sortField: field, sortDirection: direction });
  }

  onPageSizeChange(size: number): void {
    this.selectors.setFilters({ pageSize: size, page: 1 });
  }

  goToPage(page: number): void {
    this.selectors.setFilters({ page });
  }

  onRowClick(pokemon: Pokemon): void {
    this.rowSelected.emit(pokemon);
  }

  onRetry(): void {
    this.store.retry();
  }

  totalStat(pokemon: Pokemon): number {
    return totalBaseStat(pokemon);
  }

  statFor(pokemon: Pokemon, name: StatName): number {
    return statValue(pokemon, name);
  }

  sortIndicator(field: SortField): string {
    const current = this.selectors.currentFilters;
    if (current.sortField !== field) return '';
    return current.sortDirection === 'asc' ? '▲' : '▼';
  }
}
