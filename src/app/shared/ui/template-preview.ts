import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { Template } from '../../core/models/template.model';
import { renderPreview } from '../../core/thymeleaf/preview';

/**
 * Shows a template in an iframe that cannot run scripts, so the markup and styles of a template
 * (imported ones included) never reach the app. `allow-same-origin` is only there to restore the
 * scroll position; never add `allow-scripts` next to it.
 */
@Component({
  selector: 'app-template-preview',
  host: { class: 'block' },
  template: `
    <iframe
      sandbox="allow-same-origin"
      class="block h-full w-full bg-white"
      [title]="'Preview of ' + template().name"
      [srcdoc]="document()"
      (load)="onLoad($event)"
    ></iframe>
  `,
})
export class TemplatePreview {
  private readonly sanitizer = inject(DomSanitizer);
  private scrollTop = 0;

  readonly template = input.required<Template>();
  /** Unsaved content; defaults to the saved one. */
  readonly content = input<string>();

  private readonly templateId = computed(() => this.template().id);
  private readonly source = computed(() =>
    renderPreview(this.template(), this.content() ?? this.template().content),
  );
  private readonly rendered = signal('');
  protected readonly document = computed(() =>
    this.sanitizer.bypassSecurityTrustHtml(this.rendered()),
  );

  constructor() {
    // Reloading the iframe on every keystroke would make it flicker.
    effect((onCleanup) => {
      const source = this.source();
      const timer = setTimeout(() => this.rendered.set(source), 150);
      onCleanup(() => clearTimeout(timer));
    });
    effect(() => {
      this.templateId();
      this.scrollTop = 0;
    });
  }

  protected onLoad(event: Event) {
    const view = (event.target as HTMLIFrameElement).contentWindow;
    if (!view) return;
    view.scrollTo(0, this.scrollTop);
    view.addEventListener('scroll', () => (this.scrollTop = view.scrollY), { passive: true });
  }
}
