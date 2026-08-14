import { ChangeDetectionStrategy, Component, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { Subject, of } from 'rxjs';
import { debounceTime, distinctUntilChanged, switchMap } from 'rxjs/operators';
import { PokemonStore } from '../../../pokedex/state/pokemon.store';
import { Pokemon } from '../../../pokedex/models/pokemon.model';
import { SEARCH_DEBOUNCE_MS } from '../../../common/constants/api.constants';

/**
 * Debounced typeahead over the Pokémon cache. Emits `picked` when the user
 * selects a suggestion; the parent (team-form) owns the actual chip list
 * and enforces min/max selection.
 */
@Component({
  selector: 'app-pokemon-autocomplete',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './pokemon-autocomplete.component.html',
  styleUrl: './pokemon-autocomplete.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PokemonAutocompleteComponent {
  private readonly store = inject(PokemonStore);

  readonly picked = output<Pokemon>();

  protected readonly query = signal('');
  protected readonly isOpen = signal(false);

  private readonly query$ = new Subject<string>();

  protected readonly results = toSignal(
    this.query$.pipe(
      debounceTime(SEARCH_DEBOUNCE_MS),
      distinctUntilChanged(),
      switchMap((term) => {
        // Typeahead runs against the already-cached Pokémon list (task 5
        // allows "cached list or the API" — the Pokédex table pre-warms
        // this cache on load).
        const trimmed = term.trim().toLowerCase();
        if (trimmed.length === 0) return of([] as Pokemon[]);
        const matches = this.store
          .getAllCached()
          .filter((p) => p.name.toLowerCase().includes(trimmed))
          .slice(0, 8);
        return of(matches);
      }),
    ),
    { initialValue: [] as Pokemon[] },
  );

  onInput(value: string): void {
    this.query.set(value);
    this.isOpen.set(true);
    this.query$.next(value);
  }

  onFocus(): void {
    if (this.query().trim().length > 0) this.isOpen.set(true);
  }

  onBlur(): void {
    // Delay so a click on a suggestion registers before we close the list.
    setTimeout(() => this.isOpen.set(false), 150);
  }

  select(pokemon: Pokemon): void {
    this.picked.emit(pokemon);
    this.query.set('');
    this.isOpen.set(false);
  }
}
