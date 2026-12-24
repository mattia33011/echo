// Loaded through a dynamic import only (see CodeEditor), so Monaco stays out of the initial bundle.
import * as monaco from 'monaco-editor/editor/editor.api';
import 'monaco-editor/features/register.all';
import 'monaco-editor/languages/definitions/html/register';
import 'monaco-editor/languages/features/html/register';
import { registerThymeleaf, thymeleafDecorations } from './thymeleaf-language';

self.MonacoEnvironment = {
  getWorker: (_id, label) =>
    label === 'html'
      ? new Worker(new URL('./html.worker', import.meta.url), { type: 'module' })
      : new Worker(new URL('./editor.worker', import.meta.url), { type: 'module' }),
};

// Monaco needs literal hex values; keep them in step with the tokens in styles.css.
monaco.editor.defineTheme('echo-light', {
  base: 'vs',
  inherit: true,
  rules: [],
  colors: {
    'editor.background': '#ffffff',
    'editor.foreground': '#14201f',
    'editorLineNumber.foreground': '#7d8d8a',
    'editorLineNumber.activeForeground': '#14201f',
    'editorCursor.foreground': '#2e6c6a',
  },
});
monaco.editor.defineTheme('echo-dark', {
  base: 'vs-dark',
  inherit: true,
  rules: [],
  colors: {
    'editor.background': '#151e1d',
    'editor.foreground': '#e3eae9',
    'editorLineNumber.foreground': '#6a7c79',
    'editorLineNumber.activeForeground': '#e3eae9',
    'editorCursor.foreground': '#74bdb8',
  },
});

registerThymeleaf();

export { monaco, thymeleafDecorations };
