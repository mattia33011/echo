import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, signal } from '@angular/core';
import { ExportFormat, download, exportFormats, exportTemplate } from '../../core/export/export';
import { Template } from '../../core/models/template.model';
import { findInputs } from '../../core/thymeleaf/inputs';

export interface ExportData {
  template: Template;
  /** What is in the editor, when it differs from the saved version. */
  draft?: string;
}

const FORMATS: Record<ExportFormat, { label: string; description: string }> = {
  HTML: { label: 'HTML', description: 'The template as it is, ready for a Thymeleaf server' },
  TXT: { label: 'Plain text', description: 'The text version, with its expressions' },
  JSON: { label: 'JSON', description: 'Everything Echo needs to import it again' },
};

@Component({
  selector: 'app-export-dialog',
  template: `
    <form class="dialog" (submit)="$event.preventDefault(); export()">
      <h2 id="dialog-title" class="dialog-title">Export template</h2>
      <fieldset class="flex flex-col gap-1.5">
        <legend class="mb-1.5 font-medium">Format</legend>
        @for (option of formats; track option) {
          <label class="choice">
            <input
              type="radio"
              name="format"
              [checked]="format() === option"
              (change)="format.set(option)"
            />
            <span>
              <span class="block font-medium">{{ labels[option].label }}</span>
              <span class="text-muted">{{ labels[option].description }}</span>
            </span>
          </label>
        }
      </fieldset>
      @if (data.draft !== undefined) {
        <fieldset class="flex flex-col gap-1.5">
          <legend class="mb-1.5 font-medium">Content</legend>
          <label class="choice">
            <input
              type="radio"
              name="source"
              [checked]="!useDraft()"
              (change)="useDraft.set(false)"
            />
            <span>
              Version <span class="font-mono">{{ data.template.version }}</span>
            </span>
          </label>
          <label class="choice">
            <input
              type="radio"
              name="source"
              [checked]="useDraft()"
              (change)="useDraft.set(true)"
            />
            <span>Current draft</span>
          </label>
        </fieldset>
      }
      @if (inputs().length) {
        <p class="text-muted">
          Data to provide:
          <span class="font-mono text-xs break-words text-ink">{{ inputs().join(', ') }}</span>
        </p>
      }
      <div class="dialog-actions">
        <button type="button" class="btn btn-outline" (click)="ref.close()">Cancel</button>
        <button type="submit" class="btn btn-primary">Export {{ labels[format()].label }}</button>
      </div>
    </form>
  `,
})
export class ExportDialog {
  protected readonly ref = inject<DialogRef<void>>(DialogRef);
  protected readonly data = inject<ExportData>(DIALOG_DATA);

  protected readonly labels = FORMATS;
  protected readonly formats = exportFormats(this.data.template);
  protected readonly format = signal(this.formats[0]);
  protected readonly useDraft = signal(false);
  private readonly draft = computed(() => (this.useDraft() ? this.data.draft : undefined));
  protected readonly inputs = computed(() =>
    this.data.template.renderEngine === 'THYMELEAF'
      ? findInputs(this.draft() ?? this.data.template.content)
      : [],
  );

  protected export() {
    download(exportTemplate(this.data.template, this.format(), this.draft()));
    this.ref.close();
  }
}
