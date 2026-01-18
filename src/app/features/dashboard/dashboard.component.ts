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

  vantaEffect = signal<any>(null);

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
  private useVantaTheme(options: any, kind: 'WAVES' | 'DOTS') {
    this.vantaEffect.set(VANTA[kind](options));
  }
  private setVantaTheme(isDarkMode: boolean) {
    if (isDarkMode)
      //Dark Theme
      this.useVantaTheme(
        {
          el: '#echo-background',
          mouseControls: false,
          touchControls: false,
          gyroControls: false,
          minHeight: 100.0,
          minWidth: 100.0,
          scale: 1.0,
          scaleMobile: 1.0,
          shininess: 0.0,
          zoom: 1.14,
          color: '#0b1919',
          waveHeight: 2.5,
          waveSpeed: 1.5,
        },
        'WAVES',
      );
    else
      //Light Theme
      this.useVantaTheme(
        {
          el: '#echo-background',
          mouseControls: false,
          touchControls: false,
          gyroControls: false,
          minHeight: 200.0,
          minWidth: 200.0,
          scale: 1.0,
          scaleMobile: 1.0,
          color: '#5bb6ab', //'#51cdbe',
          backgroundColor: '#fffdf8',
          size: 4.8,
          spacing: 82.0,
          showLines: false,
        },
        'DOTS',
      );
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
  ngOnDestroy() {
    this.vantaEffect()?.destroy();
  }
}
