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
import { RenderEngineService } from '../../core/services/render-engine.service';
import { ButtonModule } from 'primeng/button';
import { DialogService } from 'primeng/dynamicdialog';
import { VersioningDialogComponent } from '../../shared/dialogs/versioning-dialog.component';
import { MessageService } from 'primeng/api';
import { ThemeService } from '../../core/services/theme.service';
import { SplitterModule } from 'primeng/splitter';
import { ToggleButtonModule } from 'primeng/togglebutton';
import { FormsModule } from '@angular/forms';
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
  messageService = inject(MessageService);
  sanitizer = inject(DomSanitizer);

  // Signal for preview visibility
  showPreview = signal(true);

  private editor: any; // Monaco Editor instance

  // Computed template from store (reactive)
  private _template = computed(() => {
    const id = this.id();
    return id ? this.templateService.getById(id) : undefined;
  });

  // Public signal for template
  template = this._template;

  // Safe HTML content for preview
  safeContent = signal<SafeHtml>('');

  // Helper to store ref
  private editorContainerRef: ElementRef | undefined;

  // We use a setter to detect when the editor container is available in the DOM
  @ViewChild('editorContainer') set editorContainer(el: ElementRef | undefined) {
    this.editorContainerRef = el;
    if (el && this.template()) {
      this.initEditor(el);
    }
  }

  constructor() {
    // Trigger fetch when ID changes
    effect(() => {
      const id = this.id();
      if (id) {
        // This will fetch from API and update the store, which updates _template signal above
        this.templateService.get(id).subscribe({
          error: (err) => console.error('Failed to load template', err),
        });
      }
    });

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
        } else if (this.editorContainerRef) {
          this.initEditor(this.editorContainerRef);
        }
      }
    });
  }

  // Removed ngAfterViewInit as we use the setter
  // ...
  renderEngineService = inject(RenderEngineService);

  // ...

  private async initEditor(el: ElementRef) {
    if (this.editor) {
      this.editor.dispose();
    }

    const tmpl = this.template();

    const editorOptions = {
      value: tmpl?.content || '',
      language: tmpl?.syntax === 'HTML' ? 'html' : 'plaintext',
      theme: this.themeService.isDarkMode() ? 'vs-dark' : 'vs',
      automaticLayout: true,
      minimap: { enabled: false },
      scrollBeyondLastLine: false,
      padding: { top: 16, bottom: 16 },
    };

    this.editor = await this.monacoService.initMonaco(el.nativeElement, editorOptions);

    // Init Render Engine Support if needed
    if (tmpl?.renderEngine === 'THYMELEAF') {
      const monaco = (window as any).monaco;
      this.renderEngineService.initThymeleaf(monaco);
      this.renderEngineService.attach(this.editor, monaco);
    }

    // Listen to changes
    this.editor.onDidChangeModelContent(() => {
      const val = this.editor.getValue();
      this.updatePreview(val);
    });
  }

  private updatePreview(content: string) {
    if (this.template()?.syntax === 'HTML' && this.template()?.renderEngine === 'THYMELEAF') {
      content = this.renderEngineService.highlightHtml(content);
    }
    this.safeContent.set(this.sanitizer.bypassSecurityTrustHtml(content));
  }

  togglePreview() {
    this.showPreview.update((v) => !v);
  }

  exportTemplate() {
    const tmpl = this.template();
    if (!tmpl) return;

    const dataStr =
      'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(tmpl, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute('href', dataStr);
    downloadAnchorNode.setAttribute(
      'download',
      `${tmpl.name.replace(/\s+/g, '_')}_v${tmpl.version}.json`,
    );
    document.body.appendChild(downloadAnchorNode); // required for firefox
    downloadAnchorNode.click();
    downloadAnchorNode.remove();

    this.messageService.add({
      severity: 'info',
      summary: 'Exported',
      detail: 'Template exported to JSON',
    });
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
        this.templateService
          .update(currentTmpl.id, {
            content: content,
            version: result.version,
          })
          .subscribe({
            next: () => {
              this.messageService.add({
                severity: 'success',
                summary: 'Saved',
                detail: `Version ${result.version} saved successfully.`,
                life: 3000,
              });
            },
            error: (err) => {
              console.error('Failed to save', err);
              this.messageService.add({
                severity: 'error',
                summary: 'Error',
                detail: 'Failed to save template. API might be unreachable.',
              });
            },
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
