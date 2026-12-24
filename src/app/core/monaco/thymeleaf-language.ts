import * as monaco from 'monaco-editor/editor/editor.api';
import { findExpressions } from '../thymeleaf/expressions';

const ATTRIBUTES =
  'text utext if unless each object value href src style class id fragment replace insert include inline'.split(
    ' ',
  );

const VARIABLES: Record<string, string> = {
  firstname: 'User First Name',
  lastname: 'User Last Name',
  email: 'User Email',
  company: 'Company Name',
  address: 'Company Address',
  today: 'Current Date',
  id: 'Order ID',
};

const LINKS: Record<string, string> = {
  home: 'Home Page',
  dashboard: 'User Dashboard',
  profile: 'User Profile',
  settings: 'App Settings',
  logout: 'Logout',
};

/** Shortcuts typed in the editor: `$var.x`, `$th.x` and `$link.x`. */
const SHORTCUTS: Record<
  string,
  { known: Record<string, string>; custom: string; insert: (name: string) => string }
> = {
  '$var.': { known: VARIABLES, custom: 'Custom Variable', insert: (name) => `[(\${${name}})]` },
  '$th.': { known: VARIABLES, custom: 'Custom Variable', insert: (name) => `\${${name}}` },
  '$link.': { known: LINKS, custom: 'Custom Link', insert: (name) => `@{/${name}}` },
};

// An open tag, any number of complete attributes, then the attribute being typed.
const IN_TAG = /<[a-zA-Z][\w-]*(?:\s+[\w:.-]+(?:=(?:"[^"]*"|'[^']*'))?)*\s+([\w:-]*)$/;

export function registerThymeleaf() {
  const { CompletionItemKind, CompletionItemInsertTextRule } = monaco.languages;

  monaco.languages.registerCompletionItemProvider('html', {
    triggerCharacters: ['.', '$', ':'],
    provideCompletionItems(model, { lineNumber, column }) {
      const before = model.getLineContent(lineNumber).slice(0, column - 1);
      const rangeOf = (typed: string) =>
        new monaco.Range(lineNumber, column - typed.length, lineNumber, column);

      const shortcut = before.match(/(\$(?:var|th|link)\.)([\w.]*)$/);
      if (shortcut) {
        const [typed, prefix, partial] = shortcut;
        const { known, custom, insert } = SHORTCUTS[prefix];
        const entries = Object.entries(known);
        // Only when nothing known matches: an exact match would rank above `firstname` for `fir`.
        if (partial && !entries.some(([name]) => name.startsWith(partial))) {
          entries.push([partial, custom]);
        }
        return {
          incomplete: true,
          suggestions: entries.map(([name, detail]) => ({
            label: name,
            detail,
            kind: CompletionItemKind.Variable,
            filterText: prefix + name,
            insertText: insert(name),
            range: rangeOf(typed),
          })),
        };
      }

      const attribute = before.match(IN_TAG);
      return {
        suggestions: !attribute
          ? []
          : ATTRIBUTES.map((name) => ({
              label: `th:${name}`,
              kind: CompletionItemKind.Property,
              insertText: `th:${name}="$1"`,
              insertTextRules: CompletionItemInsertTextRule.InsertAsSnippet,
              range: rangeOf(attribute[1]),
            })),
      };
    },
  });

  monaco.languages.registerCodeLensProvider('html', {
    provideCodeLenses: (model) => ({
      lenses: findExpressions(model.getValue()).map(({ kind, name, source, start, end }) => ({
        id: `${kind}-${start}`,
        range: monaco.Range.fromPositions(model.getPositionAt(start), model.getPositionAt(end)),
        command: { id: '', title: name, tooltip: `Full Syntax: ${source}` },
      })),
    }),
  });
}

export function thymeleafDecorations(
  model: monaco.editor.ITextModel,
): monaco.editor.IModelDeltaDecoration[] {
  return findExpressions(model.getValue()).map(({ kind, start, end }) => ({
    range: monaco.Range.fromPositions(model.getPositionAt(start), model.getPositionAt(end)),
    options: { inlineClassName: `th-${kind}` },
  }));
}
