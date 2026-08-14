import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { PokedexTableComponent } from '../components/pokedex-table/pokedex-table.component';
import { PokemonDetailPanelComponent } from '../components/pokemon-detail-panel/pokemon-detail-panel.component';
import { Pokemon } from '../models/pokemon.model';

/**
 * Top-level Pokédex route: table + slide-in detail panel, wired together
 * by a single local signal (selectedPokemonId).
 */
@Component({
  selector: 'app-pokedex-page',
  standalone: true,
  imports: [PokedexTableComponent, PokemonDetailPanelComponent],
  templateUrl: './pokedex-page.component.html',
  styleUrl: './pokedex-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PokedexPage {
  protected readonly selectedPokemonId = signal<number | null>(null);

  onRowSelected(pokemon: Pokemon): void {
    this.selectedPokemonId.set(pokemon.id);
  }

  onPanelClosed(): void {
    this.selectedPokemonId.set(null);
  }
}
