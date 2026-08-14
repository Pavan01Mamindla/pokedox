import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/**
 * User-friendly error placeholder with a Retry action. Used anywhere an
 * async request fails so we never show a raw error dump or fail silently.
 */
@Component({
  selector: 'app-error-state',
  standalone: true,
  templateUrl: './error-state.component.html',
  styleUrl: './error-state.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ErrorStateComponent {
  readonly message = input('Something went wrong. Please try again.');
  readonly retry = output<void>();

  onRetry(): void {
    this.retry.emit();
  }
}
