import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject } from '@angular/core';

export interface ConfirmData {
  title: string;
  message: string;
  confirm: string;
  cancel: string;
}

@Component({
  selector: 'app-confirm-dialog',
  template: `
    <div class="dialog">
      <h2 id="dialog-title" class="dialog-title">{{ data.title }}</h2>
      <p class="text-muted">{{ data.message }}</p>
      <div class="dialog-actions">
        <button type="button" class="btn btn-outline" (click)="ref.close(false)">
          {{ data.cancel }}
        </button>
        <button type="button" class="btn btn-danger" (click)="ref.close(true)">
          {{ data.confirm }}
        </button>
      </div>
    </div>
  `,
})
export class ConfirmDialog {
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);
  protected readonly data = inject<ConfirmData>(DIALOG_DATA);
}
