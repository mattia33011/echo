import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import type { editor } from 'monaco-editor/editor/editor.api';
import { ThemeService } from '../../core/services/theme.service';

type MonacoModule = typeof import('../../core/monaco/monaco');

@Component({
  selector: 'app-code-editor',
  host: { class: 'relative block bg-surface' },
  template: `
    <div #container class="absolute inset-0"></div>
    @if (failed()) {
      <p role="alert" class="absolute inset-0 p-4 text-danger">
        The code editor could not be loaded. Reload the page to try again.
      </p>
    }
  `,
})
export class CodeEditor {
  private readonly container = viewChild.required<ElementRef<HTMLElement>>('container');
  private readonly destroyRef = inject(DestroyRef);
  private readonly theme = inject(ThemeService);

  readonly value = model.required<string>();
  readonly language = input<'html' | 'plaintext'>('html');
  readonly thymeleaf = input(false);
  /** Ctrl/Cmd+S inside the editor. */
  readonly save = output<void>();

  protected readonly failed = signal(false);
  private readonly api = signal<
    (MonacoModule & { instance: editor.IStandaloneCodeEditor }) | undefined
  >(undefined);

  constructor() {
    afterNextRender(() => {
      this.load().catch((error) => {
        console.error('Failed to load Monaco', error);
        this.failed.set(true);
      });
    });

    effect(() => {
      const value = this.value();
      const instance = this.api()?.instance;
      // setValue resets the undo history, so skip it for changes that came from the editor.
      if (instance && instance.getValue() !== value) instance.setValue(value);
    });

    effect(() => {
      const language = this.language();
      const api = this.api();
      if (api) api.monaco.editor.setModelLanguage(api.instance.getModel()!, language);
    });

    effect(() => {
      const theme = this.theme.isDark() ? 'echo-dark' : 'echo-light';
      this.api()?.monaco.editor.setTheme(theme);
    });

    effect((onCleanup) => {
      const enabled = this.thymeleaf();
      const api = this.api();
      if (!api || !enabled) return;
      const { instance, thymeleafDecorations } = api;
      const decorations = instance.createDecorationsCollection();
      const update = () => decorations.set(thymeleafDecorations(instance.getModel()!));
      update();
      const subscription = instance.onDidChangeModelContent(update);
      onCleanup(() => {
        subscription.dispose();
        decorations.clear();
      });
    });
  }

  private async load() {
    const [{ monaco, thymeleafDecorations }] = await Promise.all([
      import('../../core/monaco/monaco'),
      loadStylesheet('monaco.css'),
    ]);
    if (this.destroyRef.destroyed) return;

    const instance = monaco.editor.create(this.container().nativeElement, {
      value: this.value(),
      language: this.language(),
      theme: this.theme.isDark() ? 'echo-dark' : 'echo-light',
      ariaLabel: 'Template source',
      automaticLayout: true,
      fontFamily: "'IBM Plex Mono', ui-monospace, monospace",
      fontSize: 13,
      lineHeight: 21,
      minimap: { enabled: false },
      padding: { top: 12, bottom: 12 },
      scrollBeyondLastLine: false,
      wordWrap: 'on',
    });
    instance.onDidChangeModelContent(() => this.value.set(instance.getValue()));
    instance.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => this.save.emit());
    this.destroyRef.onDestroy(() => {
      instance.getModel()?.dispose();
      instance.dispose();
    });
    this.api.set({ instance, monaco, thymeleafDecorations });
  }
}

/**
 * Angular does not link the CSS that Monaco imports from a lazy chunk, so angular.json builds it as
 * a separate, non-injected stylesheet.
 */
function loadStylesheet(href: string): Promise<void> {
  if (document.querySelector(`link[href="${href}"]`)) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.onload = () => resolve();
    link.onerror = () => {
      link.remove();
      reject(new Error(`Failed to load ${href}`));
    };
    // Before the app's styles, which refine Monaco's.
    document.head.prepend(link);
  });
}
