import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Meaningful "no data" placeholder used across the Pokédex table, team list,
 * and autocomplete dropdown whenever a successful response has zero items.
 */
@Component({
  selector: 'app-empty-state',
  standalone: true,
  templateUrl: './empty-state.component.html',
  styleUrl: './empty-state.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmptyStateComponent {
  readonly title = input('Nothing here yet');
  readonly message = input('There is no data to show right now.');
  readonly icon = input('👀');
}
