import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { DrawerModule } from 'primeng/drawer';
import { DialogService } from 'primeng/dynamicdialog';
import { MessageService } from 'primeng/api';

import { TemplateService } from '../../core/services/template.service';
import { ThemeService } from '../../core/services/theme.service';
import { CreateTemplateDialogComponent } from '../../shared/dialogs/create-template-dialog.component';
import { ImportDialogComponent } from '../../shared/dialogs/import-dialog.component';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, ButtonModule, TooltipModule, DrawerModule],
  templateUrl: './sidebar.component.html',
  styles: [
    `
      :host {
        display: contents;
      }
    `,
  ],
})
export class SidebarComponent {
  templateService = inject(TemplateService);
  themeService = inject(ThemeService);
  dialogService = inject(DialogService);
  messageService = inject(MessageService);
  router = inject(Router);

  mobileVisible = false;

  toggleMobile() {
    this.mobileVisible = !this.mobileVisible;
  }

  importTemplate() {
    const ref = this.dialogService.open(ImportDialogComponent, {
      header: 'Import Template',
      width: '500px',
      modal: true,
      closeOnEscape: true,
    });

    ref?.onClose.subscribe((content: any) => {
      if (content) {
        this.templateService
          .create({
            name: content.name + ' (Imported)',
            type: content.type || 'HTML',
            syntax: content.syntax || 'HTML',
            renderEngine: content.renderEngine || (content.type === 'HTML' ? 'THYMELEAF' : 'NONE'),
            content: content.content,
          })
          .subscribe((newTmpl) => {
            this.messageService.add({
              severity: 'success',
              summary: 'Imported',
              detail: 'Template imported successfully',
            });
            this.router.navigate(['/editor', newTmpl.id]);
            this.mobileVisible = false;
          });
      }
    });
  }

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
        this.messageService.add({
          severity: 'success',
          summary: 'Created',
          detail: `Template "${newTemplate.name}" created successfully.`,
          life: 3000,
        });
        this.router.navigate(['/editor', newTemplate.id]);
        this.mobileVisible = false;
      }
    });
  }
}
