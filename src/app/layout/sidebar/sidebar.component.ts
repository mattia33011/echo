import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { DrawerModule } from 'primeng/drawer';
import { DialogService } from 'primeng/dynamicdialog';
import { TemplateService } from '../../core/services/template.service';
import { ThemeService } from '../../core/services/theme.service';
import { CreateTemplateDialogComponent } from '../../shared/dialogs/create-template-dialog.component';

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
  router = inject(Router);

  mobileVisible = false;

  toggleMobile() {
    this.mobileVisible = !this.mobileVisible;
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
        this.router.navigate(['/editor', newTemplate.id]);
        this.mobileVisible = false;
      }
    });
  }
}
