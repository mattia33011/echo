import { Injectable, signal } from '@angular/core';

export interface Toast {
  id: number;
  kind: 'success' | 'error';
  message: string;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private nextId = 0;
  private readonly _toasts = signal<Toast[]>([]);
  readonly toasts = this._toasts.asReadonly();

  success(message: string) {
    const id = this.add('success', message);
    setTimeout(() => this.dismiss(id), 4000);
  }

  /** Errors stay until dismissed. */
  error(message: string) {
    this.add('error', message);
  }

  dismiss(id: number) {
    this._toasts.update((list) => list.filter((t) => t.id !== id));
  }

  private add(kind: Toast['kind'], message: string): number {
    const id = this.nextId++;
    this._toasts.update((list) => [...list, { id, kind, message }]);
    return id;
  }
}
