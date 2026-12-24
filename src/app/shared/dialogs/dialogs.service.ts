import { Dialog } from '@angular/cdk/dialog';
import { ComponentType } from '@angular/cdk/portal';
import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Template } from '../../core/models/template.model';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmDialog, ConfirmData } from './confirm-dialog';
import { CreateDialog } from './create-dialog';
import { ImportDialog } from './import-dialog';
import { ExportData, ExportDialog } from './export-dialog';
import { VersionData, VersionDialog } from './version-dialog';

@Injectable({ providedIn: 'root' })
export class Dialogs {
  private readonly dialog = inject(Dialog);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastService);

  async createTemplate() {
    const created = await this.open<Template>(CreateDialog);
    if (created) await this.router.navigate(['/editor', created.id]);
  }

  async importTemplate() {
    const imported = await this.open<Template>(ImportDialog);
    if (imported) {
      this.toasts.success(`Imported “${imported.name}”.`);
      await this.router.navigate(['/editor', imported.id]);
    }
  }

  /** Resolves to the chosen version, or undefined when cancelled. */
  chooseVersion(data: VersionData) {
    return this.open<string>(VersionDialog, data);
  }

  async exportTemplate(data: ExportData) {
    await this.open<void>(ExportDialog, data);
  }

  async confirm(data: ConfirmData): Promise<boolean> {
    return (await this.open<boolean>(ConfirmDialog, data)) ?? false;
  }

  private open<R>(component: ComponentType<unknown>, data?: unknown): Promise<R | undefined> {
    const ref = this.dialog.open<R>(component, {
      data,
      width: '28rem',
      maxWidth: 'calc(100vw - 2rem)',
      backdropClass: 'dialog-backdrop',
      ariaLabelledBy: 'dialog-title',
    });
    return firstValueFrom(ref.closed);
  }
}
