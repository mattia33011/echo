import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { DialogService } from 'primeng/dynamicdialog';
import { TemplateService } from '../../core/services/template.service';
import { CreateTemplateDialogComponent } from '../../shared/dialogs/create-template-dialog.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, ButtonModule, CardModule, RouterLink],
  templateUrl: './dashboard.component.html',
  styles: [
    `
      :host {
        display: block;
        height: 100%;
      }
    `,
  ],
})
export class DashboardComponent {
  templateService = inject(TemplateService);
  dialogService = inject(DialogService);
  router = inject(Router);

  create() {
    const ref = this.dialogService.open(CreateTemplateDialogComponent, {
      header: 'Create New Template',
      width: '400px',
      modal: true,
      dismissableMask: true,
      closeOnEscape: true,
    });

    ref?.onClose.subscribe((newTemplate) => {
      if (newTemplate) {
        this.router.navigate(['/editor', newTemplate.id]);
      }
    });
  }
}
