import { Component, inject } from '@angular/core';
import { ToastService } from '../../core/services/toast.service';
import { Icon } from './icon';

@Component({
  selector: 'app-toasts',
  imports: [Icon],
  host: {
    class: 'fixed right-4 bottom-4 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2',
    role: 'status',
  },
  template: `
    @for (toast of service.toasts(); track toast.id) {
      <div
        class="flex items-start gap-2 rounded-md border bg-surface py-2 pr-2 pl-3 shadow-lg"
        [class]="toast.kind === 'error' ? 'border-danger text-danger' : 'border-line'"
      >
        <p class="flex-1 py-1.5">{{ toast.message }}</p>
        <button
          type="button"
          class="btn btn-icon"
          aria-label="Dismiss"
          (click)="service.dismiss(toast.id)"
        >
          <app-icon name="close" />
        </button>
      </div>
    }
  `,
})
export class Toasts {
  protected readonly service = inject(ToastService);
}
