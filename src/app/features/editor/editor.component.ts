import {
  Component,
  inject,
  input,
  ElementRef,
  ViewChild,
  AfterViewInit,
  OnDestroy,
  effect,
  computed,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { TemplateService } from '../../core/services/template.service';
import { MonacoService } from '../../core/services/monaco.service';
import { ButtonModule } from 'primeng/button';
import { DialogService } from 'primeng/dynamicdialog';
import { VersioningDialogComponent } from '../../shared/dialogs/versioning-dialog.component';
import { ThemeService } from '../../core/services/theme.service';

import { SplitterModule } from 'primeng/splitter';
import { ToggleButtonModule } from 'primeng/togglebutton';
import { FormsModule } from '@angular/forms'; // For toggle button ngModel
import { RouterLink } from '@angular/router';
import { TooltipModule } from 'primeng/tooltip';

@Component({
  selector: 'app-editor',
  standalone: true,
  imports: [
    CommonModule,
    ButtonModule,
    RouterLink,
    TooltipModule,
    SplitterModule,
    ToggleButtonModule,
    FormsModule,
  ],
  templateUrl: './editor.component.html',
})
export class EditorComponent implements OnDestroy {
  id = input<string>();

  templateService = inject(TemplateService);
  monacoService = inject(MonacoService);
  dialogService = inject(DialogService);
  themeService = inject(ThemeService);
  sanitizer = inject(DomSanitizer);

  // Signal for preview visibility
  showPreview = signal(true);

  // We use a setter to detect when the editor container is available in the DOM
  @ViewChild('editorContainer') set editorContainer(el: ElementRef | undefined) {
    if (el) {
      this.initEditor(el);
    }
  }

  private editor: any; // Monaco Editor instance
  private _template = computed(() => this.templateService.getById(this.id()!));

  // Public signal for template
  template = this._template;

  // Safe HTML content for preview
  safeContent = signal<SafeHtml>('');

  constructor() {
    // Update theme
    effect(() => {
      const isDark = this.themeService.isDarkMode();
      if (this.editor) {
        const monaco = (window as any).monaco;
        monaco.editor.setTheme(isDark ? 'vs-dark' : 'vs');
      }
    });

    // Update content when template changes (if editor exists)
    effect(() => {
      const tmpl = this._template();
      if (tmpl) {
        this.updatePreview(tmpl.content);

        if (this.editor) {
          const model = this.editor.getModel();
          if (model && model.getValue() !== tmpl.content) {
            this.editor.setValue(tmpl.content);
            const lang = tmpl.syntax === 'HTML' ? 'html' : 'plaintext';
            const monaco = (window as any).monaco;
            monaco.editor.setModelLanguage(model, lang);
          }
        }
      }
    });
  }

  // Removed ngAfterViewInit as we use the setter
  private async initEditor(el: ElementRef) {
    if (this.editor) {
      // If there's an existing editor, dispose it first.
      // This is crucial when toggling between Splitter and Div layouts.
      this.editor.dispose();
    }

    const tmpl = this.template();

    this.editor = await this.monacoService.initMonaco(el.nativeElement, {
      value: tmpl?.content || '',
      language: tmpl?.syntax === 'HTML' ? 'html' : 'plaintext',
      theme: this.themeService.isDarkMode() ? 'vs-dark' : 'vs',
      automaticLayout: true,
      minimap: { enabled: false },
      scrollBeyondLastLine: false,
      padding: { top: 16, bottom: 16 },
    });

    // Listen to changes
    this.editor.onDidChangeModelContent(() => {
      const val = this.editor.getValue();
      this.updatePreview(val);
    });
  }

  private updatePreview(content: string) {
    this.safeContent.set(this.sanitizer.bypassSecurityTrustHtml(content));
  }

  togglePreview() {
    this.showPreview.update((v) => !v);
  }

  save() {
    const content = this.editor.getValue();
    const currentTmpl = this.template();

    if (!currentTmpl) return;

    const ref = this.dialogService.open(VersioningDialogComponent, {
      header: 'Save & Version',
      width: '400px',
      modal: true,
      closeOnEscape: true,
      data: {
        currentVersion: currentTmpl.version,
      },
    });

    ref?.onClose.subscribe((result) => {
      if (result && result.version) {
        this.templateService.update(currentTmpl.id, {
          content: content,
          version: result.version,
        });
      }
    });
  }

  ngOnDestroy() {
    if (this.editor) {
      this.editor.dispose();
    }
  }
}
