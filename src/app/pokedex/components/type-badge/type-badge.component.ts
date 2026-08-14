import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { typeColorVar } from '../../../common/utils/color.util';

/** Small colored pill for a single Pokémon type (e.g. "fire", "water"). */
@Component({
  selector: 'app-type-badge',
  standalone: true,
  template: `<span class="type-badge" [style.background]="color()">{{ type() }}</span>`,
  styles: [`
    .type-badge {
      display: inline-block;
      padding: 2px 9px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
      text-transform: capitalize;
      color: rgba(0, 0, 0, 0.75);
      letter-spacing: 0.2px;
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TypeBadgeComponent {
  readonly type = input.required<string>();
  readonly color = computed(() => typeColorVar(this.type()));
}
