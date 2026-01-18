import { Component, inject, signal, computed, OnInit, effect } from '@angular/core';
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
import { ThemeService } from '../../core/services/theme.service';

declare var VANTA: any;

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
  themeService = inject(ThemeService);
  dialogService = inject(DialogService);
  router = inject(Router);

  searchQuery = signal('');
  loading = signal(true);

  filteredTemplates = computed(() => {
    const query = this.searchQuery().toLowerCase();
    return this.templateService.templates().filter((t) => t.name.toLowerCase().includes(query));
  });

  constructor() {
    effect(() => {
      this.setVantaTheme(this.themeService.isDarkMode());
    });
  }

  private setVantaTheme(isDarkMode: boolean) {
    const vantaTheme = isDarkMode ? { //Dark Theme
      color: "#0b1919" ,
    } : { //Light Theme
          color: "#5a8a8a"//"#9b9b9b",
        };
    VANTA.WAVES({
      el: '#echo-background',
      mouseControls: false,
      touchControls: false,
      gyroControls: false,
      minHeight: 100.0,
      minWidth: 100.0,
      scale: 1.0,
      scaleMobile: 1.0,
      shininess: 0.0,
      waveHeight: 2.5,
      waveSpeed: 1.5,
      zoom: 1.14,
      ...vantaTheme,
    });
  }

  ngOnInit() {
    this.loading.set(false);
    this.templateService.refresh();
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
