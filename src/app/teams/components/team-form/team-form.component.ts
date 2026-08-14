import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TeamApiService } from '../../services/team-api.service';
import { TeamStore } from '../../state/team.store';
import { PokemonStore } from '../../../pokedex/state/pokemon.store';
import { Pokemon } from '../../../pokedex/models/pokemon.model';
import { PokemonAutocompleteComponent } from '../pokemon-autocomplete/pokemon-autocomplete.component';
import { uniqueTeamNameValidator } from './team-name.validator';
import {
  TEAM_MAX_POKEMON,
  TEAM_MIN_POKEMON,
  TEAM_NAME_MAX_LENGTH,
  TEAM_NAME_MIN_LENGTH,
} from '../../../common/constants/api.constants';

interface TeamFormValue {
  name: string;
}

/** Fixed trainer id used for all teams created from this UI (no auth in scope). */
const DEFAULT_TRAINER_ID = 1;

/**
 * Reactive team-builder form: name (required, length-bounded, async-unique)
 * + a Pokémon picker backed by chips (min 1 / max 6). Errors only render
 * once a field is dirty or touched — never on a pristine field.
 */
@Component({
  selector: 'app-team-form',
  standalone: true,
  imports: [ReactiveFormsModule, PokemonAutocompleteComponent],
  templateUrl: './team-form.component.html',
  styleUrl: './team-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeamFormComponent {
  private readonly api = inject(TeamApiService);
  private readonly teamStore = inject(TeamStore);
  protected readonly pokemonStore = inject(PokemonStore);

  protected readonly minPokemon = TEAM_MIN_POKEMON;
  protected readonly maxPokemon = TEAM_MAX_POKEMON;

  protected readonly selectedPokemon = signal<Pokemon[]>([]);
  protected readonly hasSubmitted = signal(false);

  protected readonly form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.minLength(TEAM_NAME_MIN_LENGTH),
        Validators.maxLength(TEAM_NAME_MAX_LENGTH),
      ],
      asyncValidators: [uniqueTeamNameValidator(this.api)],
    }),
  });

  protected readonly rosterValid = computed(
    () => this.selectedPokemon().length >= this.minPokemon && this.selectedPokemon().length <= this.maxPokemon,
  );

  get nameControl() {
    return this.form.controls.name;
  }

  /** True only when the error should actually render (dirty/touched or submitted). */
  showNameError(errorKey: string): boolean {
    const control = this.nameControl;
    const interacted = control.dirty || control.touched || this.hasSubmitted();
    return interacted && control.hasError(errorKey);
  }

  addPokemon(pokemon: Pokemon): void {
    if (this.selectedPokemon().some((p) => p.id === pokemon.id)) return;
    if (this.selectedPokemon().length >= this.maxPokemon) return;
    this.selectedPokemon.update((list) => [...list, pokemon]);
  }

  removePokemon(id: number): void {
    this.selectedPokemon.update((list) => list.filter((p) => p.id !== id));
  }

  onSubmit(): void {
    this.hasSubmitted.set(true);
    this.form.markAllAsTouched();

    if (this.form.invalid || !this.rosterValid()) {
      return;
    }

    this.teamStore.createTeam({
      trainerId: DEFAULT_TRAINER_ID,
      name: this.form.getRawValue().name.trim(),
      pokemonIds: this.selectedPokemon().map((p) => p.id),
    });

    this.form.reset({ name: '' });
    this.selectedPokemon.set([]);
    this.hasSubmitted.set(false);
  }
}
