import { DialogRef } from '@angular/cdk/dialog';
import { Component, inject, signal } from '@angular/core';
import { NewTemplate, Template, parseImport } from '../../core/models/template.model';
import { TemplateService } from '../../core/services/template.service';
import { Icon } from '../ui/icon';

const MAX_BYTES = 1_000_000;

@Component({
  selector: 'app-import-dialog',
  imports: [Icon],
  template: `
    <div class="dialog">
      <h2 id="dialog-title" class="dialog-title">Import template</h2>

      <label
        class="flex flex-col items-center gap-2 rounded-md border border-dashed border-control p-8 text-center transition-colors hover:bg-raised has-focus-visible:outline-2 has-focus-visible:outline-accent"
        [class.bg-raised]="dragging()"
        (dragover)="$event.preventDefault(); dragging.set(true)"
        (dragleave)="dragging.set(false)"
        (drop)="drop($event)"
      >
        <app-icon name="import" />
        <span class="font-medium">Choose a file or drop it here</span>
        <span class="text-muted">JSON exported from Echo, HTML or plain text, up to 1 MB</span>
        <input
          #input
          type="file"
          accept=".json,.html,.htm,.txt"
          class="sr-only"
          (change)="read(input.files?.[0]); input.value = ''"
        />
      </label>

      @if (error(); as message) {
        <p role="alert" class="text-danger">{{ message }}</p>
      }

      <details>
        <summary class="cursor-pointer text-muted">JSON format</summary>
        <pre class="mt-2 overflow-x-auto rounded-md bg-raised p-3 font-mono text-xs">{{
          example
        }}</pre>
      </details>

      <div class="dialog-actions">
        <button type="button" class="btn btn-outline" (click)="ref.close()">Cancel</button>
      </div>
    </div>
  `,
})
export class ImportDialog {
  protected readonly ref = inject<DialogRef<Template>>(DialogRef);
  private readonly templates = inject(TemplateService);

  protected readonly dragging = signal(false);
  protected readonly error = signal('');
  protected readonly example = JSON.stringify(
    { name: 'My Template', content: '<h1>Hello</h1>', type: 'HTML', renderEngine: 'THYMELEAF' },
    null,
    2,
  );

  protected drop(event: DragEvent) {
    event.preventDefault();
    this.dragging.set(false);
    this.read(event.dataTransfer?.files[0]);
  }

  protected async read(file: File | undefined) {
    if (!file) return;
    this.error.set('');
    if (file.size > MAX_BYTES) {
      this.error.set('This file is larger than 1 MB.');
      return;
    }
    let template: NewTemplate;
    try {
      template = parseImport(file.name, await file.text());
    } catch (error) {
      this.error.set((error as Error).message);
      return;
    }
    try {
      const name = `${template.name} (Imported)`;
      this.ref.close(await this.templates.create({ ...template, name }));
    } catch (error) {
      console.error('Failed to import template', error);
      this.error.set(
        'The template could not be imported. Check that the API is running, then try again.',
      );
    }
  }
}
