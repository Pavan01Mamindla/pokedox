import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Generic shimmering placeholder block used to build skeleton loading
 * states (table rows, panel fields, cards) without layout jumps.
 */
@Component({
  selector: 'app-skeleton-block',
  standalone: true,
  template: `<span class="sk-shimmer" [style.width]="width()" [style.height]="height()" [style.borderRadius]="radius()"></span>`,
  styles: [`:host { display: inline-block; }`],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SkeletonBlockComponent {
  readonly width = input('100%');
  readonly height = input('14px');
  readonly radius = input('6px');
}
