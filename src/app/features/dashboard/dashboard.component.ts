import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { InputTextModule } from 'primeng/inputtext';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { SkeletonModule } from 'primeng/skeleton';
import { DialogService } from 'primeng/dynamicdialog';
import { TemplateService } from '../../core/services/template.service';
import { CreateTemplateDialogComponent } from '../../shared/dialogs/create-template-dialog.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    ButtonModule,
    CardModule,
    RouterLink,
    FormsModule,
    InputTextModule,
    IconFieldModule,
    InputIconModule,
    SkeletonModule,
  ],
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
export class DashboardComponent implements OnInit {
  templateService = inject(TemplateService);
  dialogService = inject(DialogService);
  router = inject(Router);

  searchQuery = signal('');
  loading = signal(true);

  filteredTemplates = computed(() => {
    const query = this.searchQuery().toLowerCase();
    return this.templateService.templates().filter((t) => t.name.toLowerCase().includes(query));
  });

  ngOnInit() {
    // Simulate async API call
    setTimeout(() => {
      this.loading.set(false);
    }, 1000);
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
      }
    });
  }
}
