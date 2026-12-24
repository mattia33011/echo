import { DialogRef } from '@angular/cdk/dialog';
import { Component, inject, signal } from '@angular/core';
import { FormField, form, submit, validate } from '@angular/forms/signals';
import { Template, TemplateType, newTemplate } from '../../core/models/template.model';
import { TemplateService } from '../../core/services/template.service';

@Component({
  selector: 'app-create-dialog',
  imports: [FormField],
  template: `
    <form class="dialog" novalidate (submit)="create($event)">
      <h2 id="dialog-title" class="dialog-title">New template</h2>

      <div class="flex flex-col gap-1.5">
        <label for="template-name" class="font-medium">Name</label>
        <input
          id="template-name"
          class="field"
          autocomplete="off"
          placeholder="Monthly newsletter"
          [formField]="form.name"
          [attr.aria-invalid]="showNameError()"
          aria-describedby="template-name-error"
        />
        <p id="template-name-error" class="text-danger empty:hidden">
          {{ showNameError() ? 'Enter a name for the template.' : '' }}
        </p>
      </div>

      <fieldset class="flex flex-col gap-1.5">
        <legend class="mb-1.5 font-medium">Type</legend>
        <label class="choice">
          <input type="radio" value="HTML" [formField]="form.type" />
          <span>
            <span class="block font-medium">HTML</span>
            <span class="text-muted">Emails and pages, with Thymeleaf expressions</span>
          </span>
        </label>
        <label class="choice">
          <input type="radio" value="TEXT" [formField]="form.type" />
          <span>
            <span class="block font-medium">Plain text</span>
            <span class="text-muted">Text messages and plain-text emails</span>
          </span>
        </label>
      </fieldset>

      @if (failed()) {
        <p role="alert" class="text-danger">
          The template could not be created. Check that the API is running, then try again.
        </p>
      }

      <div class="dialog-actions">
        <button type="button" class="btn btn-outline" (click)="ref.close()">Cancel</button>
        <button type="submit" class="btn btn-primary" [disabled]="form().submitting()">
          Create template
        </button>
      </div>
    </form>
  `,
})
export class CreateDialog {
  protected readonly ref = inject<DialogRef<Template>>(DialogRef);
  private readonly templates = inject(TemplateService);

  private readonly model = signal<{ name: string; type: TemplateType }>({ name: '', type: 'HTML' });
  protected readonly form = form(this.model, (path) => {
    validate(path.name, ({ value }) => (value().trim() ? undefined : { kind: 'required' }));
  });
  protected readonly failed = signal(false);
  private readonly attempted = signal(false);

  protected showNameError() {
    return this.attempted() && this.form.name().invalid();
  }

  protected async create(event: Event) {
    event.preventDefault();
    this.attempted.set(true);
    this.failed.set(false);
    await submit(this.form, async () => {
      const { name, type } = this.model();
      const content = type === 'HTML' ? '<h1>Hello World</h1>' : 'Hello World';
      try {
        this.ref.close(await this.templates.create(newTemplate(name.trim(), type, content)));
      } catch (error) {
        console.error('Failed to create template', error);
        this.failed.set(true);
      }
    });
  }
}
