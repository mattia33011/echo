import { DatePipe } from '@angular/common';
import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Template } from '../../core/models/template.model';
import { TemplateService } from '../../core/services/template.service';
import { Dialogs } from '../../shared/dialogs/dialogs.service';
import { AppHeader } from '../../shared/ui/app-header';
import { Icon } from '../../shared/ui/icon';
import { TemplatePreview } from '../../shared/ui/template-preview';

@Component({
  selector: 'app-dashboard',
  imports: [AppHeader, DatePipe, Icon, RouterLink, TemplatePreview],
  templateUrl: './dashboard.html',
  host: { class: 'flex h-dvh flex-col' },
})
export class Dashboard {
  protected readonly service = inject(TemplateService);
  protected readonly dialogs = inject(Dialogs);

  protected readonly query = signal('');
  protected readonly templates = computed(() => {
    const query = this.query().trim().toLowerCase();
    return this.service.templates().filter((t) => t.name.toLowerCase().includes(query));
  });

  /** The template in the preview pane: the last one pointed at or focused, else the first. */
  protected readonly previewed = linkedSignal<Template[], Template | undefined>({
    source: this.templates,
    computation: (list, previous) => list.find((t) => t.id === previous?.value?.id) ?? list[0],
  });
}
