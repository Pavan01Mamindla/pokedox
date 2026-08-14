import { Injectable, signal } from '@angular/core';

export interface ToastMessage {
  id: number;
  text: string;
  variant: 'success' | 'error';
}

/**
 * App-wide toast notifications, driven by signals. Used primarily to
 * surface optimistic-update rollbacks (see team.store.ts).
 */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private nextId = 0;
  readonly messages = signal<ToastMessage[]>([]);

  show(text: string, variant: ToastMessage['variant'] = 'success', durationMs = 4000): void {
    const id = ++this.nextId;
    this.messages.update((list) => [...list, { id, text, variant }]);
    setTimeout(() => this.dismiss(id), durationMs);
  }

  dismiss(id: number): void {
    this.messages.update((list) => list.filter((m) => m.id !== id));
  }
}
