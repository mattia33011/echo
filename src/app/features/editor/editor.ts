import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Template } from '../../core/models/template.model';
import { TemplateService } from '../../core/services/template.service';
import { ToastService } from '../../core/services/toast.service';
import { Dialogs } from '../../shared/dialogs/dialogs.service';
import { compareInputs } from '../../core/thymeleaf/inputs';
import { AppHeader } from '../../shared/ui/app-header';
import { CodeEditor } from '../../shared/ui/code-editor';
import { Icon } from '../../shared/ui/icon';
import { Splitter } from '../../shared/ui/splitter';
import { TemplatePreview } from '../../shared/ui/template-preview';

const savedContent = (template: Template) => template.draft ?? template.content;

@Component({
  selector: 'app-editor',
  imports: [AppHeader, CodeEditor, Icon, RouterLink, RouterLinkActive, Splitter, TemplatePreview],
  templateUrl: './editor.html',
  host: {
    class: 'flex h-dvh flex-col',
    '(document:keydown.control.s)': 'saveShortcut($event)',
    '(document:keydown.meta.s)': 'saveShortcut($event)',
    '(window:beforeunload)': 'warnBeforeUnload($event)',
  },
})
export class Editor {
  protected readonly service = inject(TemplateService);
  private readonly dialogs = inject(Dialogs);
  private readonly toasts = inject(ToastService);

  /** Route parameter. */
  readonly id = input.required<string>();

  readonly template = computed(() => this.service.templates().find((t) => t.id === this.id()));

  /** What is in the editor. Starts over for another template, but survives saves and refetches. */
  readonly draft = linkedSignal<Template | undefined, string>({
    source: this.template,
    computation: (template, previous) =>
      previous && previous.source?.id === template?.id
        ? previous.value
        : template
          ? savedContent(template)
          : '',
  });
  readonly dirty = computed(() => {
    const template = this.template();
    return !!template && savedContent(template) !== this.draft();
  });

  protected readonly hasDraft = computed(() => this.template()?.draft != null);
  private readonly isThymeleaf = computed(() => this.template()?.renderEngine === 'THYMELEAF');

  protected readonly showPreview = signal(true);
  protected readonly ratio = signal(50);
  protected readonly saving = signal(false);

  /** Keeps the work without touching the published version. */
  async saveDraft() {
    const template = this.template();
    if (!template || this.saving() || !this.dirty()) return;
    const content = this.draft();
    await this.persist(template, { draft: content === template.content ? null : content });
  }

  async saveVersion() {
    const template = this.template();
    if (!template || this.saving()) return;
    const content = this.draft();
    const version = await this.dialogs.chooseVersion({
      current: template.version,
      inputs: this.isThymeleaf()
        ? compareInputs(template.content, content)
        : { added: [], removed: [] },
    });
    if (!version) return;
    const changes: Partial<Template> = { content, version };
    if (template.draft != null) changes.draft = null;
    if (await this.persist(template, changes)) this.toasts.success(`Saved version ${version}.`);
  }

  protected async discardDraft() {
    const template = this.template();
    if (!template || this.saving()) return;
    const confirmed = await this.dialogs.confirm({
      title: `Go back to version ${template.version}?`,
      message: 'The draft will be deleted.',
      confirm: 'Delete draft',
      cancel: 'Keep draft',
    });
    if (confirmed && (await this.persist(template, { draft: null }))) {
      this.draft.set(template.content);
    }
  }

  protected export() {
    const template = this.template();
    if (!template) return;
    const draft = this.draft();
    return this.dialogs.exportTemplate({
      template,
      draft: draft === template.content ? undefined : draft,
    });
  }

  private async persist(template: Template, changes: Partial<Template>): Promise<boolean> {
    this.saving.set(true);
    try {
      await this.service.update(template.id, changes);
      return true;
    } catch (error) {
      console.error('Failed to save template', error);
      this.toasts.error('The template could not be saved. Your changes are still in the editor.');
      return false;
    } finally {
      this.saving.set(false);
    }
  }

  /** Route guard: asks before dropping unsaved changes. */
  canLeave(): boolean | Promise<boolean> {
    return (
      !this.dirty() ||
      this.dialogs.confirm({
        title: 'Discard unsaved changes?',
        message: `Your changes to “${this.template()?.name}” have not been saved.`,
        confirm: 'Discard changes',
        cancel: 'Keep editing',
      })
    );
  }

  /** Outside the code editor, which handles the shortcut itself. */
  protected saveShortcut(event: Event) {
    if (event.defaultPrevented || document.querySelector('.dialog')) return;
    event.preventDefault();
    void this.saveDraft();
  }

  protected warnBeforeUnload(event: BeforeUnloadEvent) {
    if (this.dirty()) event.preventDefault();
  }
}
