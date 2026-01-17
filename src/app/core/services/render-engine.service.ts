import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class RenderEngineService {
  private _completionDisposable: any;
  private _styleInjected = false;

  constructor() {}

  initThymeleaf(monaco: any) {
    if (this._completionDisposable) {
      return; // Already registered
    }

    this._completionDisposable = monaco.languages.registerCompletionItemProvider('html', {
      triggerCharacters: ['.', '$'],
      provideCompletionItems: (model: any, position: any) => {
        // Get all text until the cursor on the current line
        const lineContent = model.getLineContent(position.lineNumber);
        const textUntilCursor = lineContent.substring(0, position.column - 1);

        const suggestions: any[] = [];

        // --- 1. Thymeleaf Attributes (th:*) ---
        // Basic check: Are we inside an HTML tag?
        if (/<[a-zA-Z0-9-]+\s+[^>]*$/.test(textUntilCursor) && !textUntilCursor.includes('=')) {
          const thAttributes = [
            'th:text',
            'th:utext',
            'th:if',
            'th:unless',
            'th:each',
            'th:object',
            'th:value',
            'th:href',
            'th:src',
            'th:style',
            'th:class',
            'th:id',
            'th:fragment',
            'th:replace',
            'th:insert',
            'th:include',
            'th:inline',
          ];
          thAttributes.forEach((attr) => {
            suggestions.push({
              label: attr,
              kind: monaco.languages.CompletionItemKind.Property,
              insertText: attr + '="$1"',
              insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
              documentation: `Thymeleaf attribute ${attr}`,
            });
          });
        }

        // --- 2. Namespace Triggers ($var., $th., $link.) ---

        // Regex to match:
        // Group 1: The prefix ($var., $th., or $link.)
        // Group 2: The partial text typed after the dot (e.g. 'us' in '$var.us')
        const match = textUntilCursor.match(/(\$var\.|\$th\.|\$link\.)([\w.]*)$/);

        if (match) {
          const prefix = match[1]; // '$var.', '$th.', or '$link.'
          const partial = match[2]; // 'user', 'home', etc.

          // Calculate proper replacement range to overwrite the prefix + partial text
          // Start column is current pos - (prefix len + partial len)
          const replaceRange = {
            startLineNumber: position.lineNumber,
            endLineNumber: position.lineNumber,
            startColumn: position.column - (prefix.length + partial.length),
            endColumn: position.column,
          };

          const knownVariables = [
            { label: 'firstname', detail: 'User First Name' },
            { label: 'lastname', detail: 'User Last Name' },
            { label: 'email', detail: 'User Email' },
            { label: 'company', detail: 'Company Name' },
            { label: 'address', detail: 'Company Address' },
            { label: 'today', detail: 'Current Date' },
            { label: 'id', detail: 'Order ID' },
          ];

          const knownLinks = [
            { label: 'home', detail: 'Home Page', url: '/home' },
            { label: 'dashboard', detail: 'User Dashboard', url: '/dashboard' },
            { label: 'profile', detail: 'User Profile', url: '/profile' },
            { label: 'settings', detail: 'App Settings', url: '/settings' },
            { label: 'logout', detail: 'Logout', url: '/logout' },
          ];

          // Helper to add suggestions
          const addSuggestion = (label: string, insertText: string, detail: string, kind: any) => {
            suggestions.push({
              label: label,
              kind: kind,
              filterText: prefix + label,
              insertText: insertText,
              range: replaceRange,
              detail: detail,
              documentation: `Inserts ${insertText}`,
            });
          };

          // 1. Add Known Items
          if (prefix === '$var.') {
            knownVariables.forEach((v) => {
              addSuggestion(
                v.label,
                `[(${'\${' + v.label + '}'})]`,
                v.detail,
                monaco.languages.CompletionItemKind.Variable,
              );
            });
          } else if (prefix === '$th.') {
            knownVariables.forEach((v) => {
              addSuggestion(
                v.label,
                `\${${v.label}}`,
                v.detail,
                monaco.languages.CompletionItemKind.Variable,
              );
            });
          } else if (prefix === '$link.') {
            knownLinks.forEach((l) => {
              addSuggestion(
                l.label,
                `@{${l.url}}`,
                l.detail,
                monaco.languages.CompletionItemKind.Reference,
              );
            });
          }

          // 2. Add Dynamic Suggestion for current input (fallback)
          // If the user types something that isn't in the list, offer to use it as-is.
          if (partial && partial.length > 0) {
            // Check if it exactly matches a known item to avoid duplicates (optional, but good UX)
            const isKnownVar = knownVariables.some((v) => v.label === partial);
            const isKnownLink = knownLinks.some((l) => l.label === partial);

            const shouldAddDynamic =
              (prefix === '$link.' && !isKnownLink) ||
              (!['$link.'].includes(prefix) && !isKnownVar);

            if (shouldAddDynamic) {
              if (prefix === '$var.') {
                addSuggestion(
                  partial,
                  `[(${'\${' + partial + '}'})]`,
                  'Custom Variable',
                  monaco.languages.CompletionItemKind.Text,
                );
              } else if (prefix === '$th.') {
                addSuggestion(
                  partial,
                  `\${${partial}}`,
                  'Custom Variable',
                  monaco.languages.CompletionItemKind.Text,
                );
              } else if (prefix === '$link.') {
                // For dynamic links, we assume the partial text IS the url path if it's custom
                addSuggestion(
                  partial,
                  `@{/${partial}}`,
                  'Custom Link',
                  monaco.languages.CompletionItemKind.Text,
                );
              }
            }
          }
        }
        return { suggestions: suggestions, incomplete: true };
      },
    });

    // CodeLens Provider
    monaco.languages.registerCodeLensProvider('html', {
      provideCodeLenses: (model: any) => {
        const text = model.getValue();
        const lenses: any[] = [];

        // Regex Patterns to find variables
        // 1. Inline [(${...})]
        const inlineRegex = /\[\(\$\{(.*?)\}\)\]/g;
        // 2. Standard ${...}
        const varRegex = /\$\{(.*?)\}/g;
        // 3. Links @{...}
        const linkRegex = /@\{(.*?)\}/g;

        const addLenses = (regex: RegExp, type: string) => {
          let match;
          // Reset lastIndex
          regex.lastIndex = 0;
          while ((match = regex.exec(text)) !== null) {
            const fullMatch = match[0];
            const content = match[1]; // The variable/link name

            const startPos = model.getPositionAt(match.index);
            const endPos = model.getPositionAt(match.index + fullMatch.length);

            const range = {
              startLineNumber: startPos.lineNumber,
              startColumn: startPos.column,
              endLineNumber: endPos.lineNumber,
              endColumn: endPos.column,
            };

            lenses.push({
              range: range,
              id: type + '-' + match.index,
              command: {
                id: '',
                title: content.trim(),
                tooltip: `Full Syntax: ${fullMatch}`,
              },
            });
          }
        };

        addLenses(inlineRegex, 'inline');

        // Simple iteration for now
        let match;
        varRegex.lastIndex = 0;
        while ((match = varRegex.exec(text)) !== null) {
          const idx = match.index;
          if (idx >= 2 && text.substring(idx - 2, idx) === '[(') {
            continue; // It's part of inline
          }
          const content = match[1];
          const startPos = model.getPositionAt(idx);
          const endPos = model.getPositionAt(idx + match[0].length);

          lenses.push({
            range: {
              startLineNumber: startPos.lineNumber,
              startColumn: startPos.column,
              endLineNumber: endPos.lineNumber,
              endColumn: endPos.column,
            },
            id: 'var-' + idx,
            command: {
              id: '',
              title: content.trim(),
              tooltip: `Full Syntax: ${match[0]}`,
            },
          });
        }

        linkRegex.lastIndex = 0;
        while ((match = linkRegex.exec(text)) !== null) {
          const idx = match.index;
          if (idx >= 2 && text.substring(idx - 2, idx) === '[(') {
            continue;
          }

          const content = match[1];
          const startPos = model.getPositionAt(idx);
          const endPos = model.getPositionAt(idx + match[0].length);

          lenses.push({
            range: {
              startLineNumber: startPos.lineNumber,
              startColumn: startPos.column,
              endLineNumber: endPos.lineNumber,
              endColumn: endPos.column,
            },
            id: 'link-' + idx,
            command: {
              id: '',
              title: content.trim(),
              tooltip: `Full Syntax: ${match[0]}`,
            },
          });
        }

        return { lenses: lenses };
      },
    });
  }

  // Helper to highlight HTML string for Live Preview
  highlightHtml(html: string): string {
    if (!html) return '';

    // ESCAPE HTML to prevent XSS if we were doing raw text,
    // BUT here we are transforming an existing HTML string that will be passed to sanitizer.
    // The sanitizer in EditorComponent (bypassSecurityTrustHtml) believes us.
    // We assume the input 'html' is what the user typed.
    // We just want to wrap specific substrings.

    // We must enable global matching
    const inlineRegex = /\[\(\$\{([\s\S]*?)\}\)\]/g;
    const varRegex = /\$\{([\s\S]*?)\}/g;
    const linkRegex = /@\{([\s\S]*?)\}/g;

    let highlighted = html;

    // 1. Inline [(${...})] -> Chip
    highlighted = highlighted.replace(inlineRegex, (match, content) => {
      // Content is the variable name, e.g. "firstname"
      return `<span class="th-chip th-chip-inline">${content.trim()}</span>`;
    });

    // 2. Link @{...} -> Chip (or just styled link, but user asked for chips for vars, usually links behave similarly in these templates)
    highlighted = highlighted.replace(linkRegex, (match, content) => {
      return `<span class="th-chip th-chip-link">${content.trim()}</span>`;
    });

    // 3. Variables ${...} -> Chip
    highlighted = highlighted.replace(varRegex, (match, content) => {
      // Avoid double processing if it was part of an inline block (though inline regex replaces with <span> so ${} pattern matches inside span content?)
      // The inline regex produces <span ...>name</span>.
      // The var regex expects ${...}.
      // Since we replaced [(${...})] with just the name inside a span, the ${...} syntax is GONE for inline matches.
      // So safe to process varRegex now.
      return `<span class="th-chip th-chip-variable">${content.trim()}</span>`;
    });

    return highlighted;
  }

  attach(editor: any, monaco: any) {
    this.injectStyles();

    // Initial Highlight
    this.updateDecorations(editor, monaco);

    // Listen to changes
    editor.onDidChangeModelContent(() => {
      this.updateDecorations(editor, monaco);
    });
  }

  private updateDecorations(editor: any, monaco: any) {
    if (!editor.getModel()) return;

    const model = editor.getModel();
    const text = model.getValue();
    const decorations: any[] = [];

    // Regex Patterns (Keep these primarily for Editor Highlighting)
    // 1. Inline Variables: [(${...})]
    // Matches [(${ followed by anything lazy until })]
    const inlineVarRegex = /\[\(\$\{[\s\S]*?\}\)\]/g;

    // 2. Standard Variables: ${...}
    // Matches ${ followed by anything lazy until }
    // Note: This might overlap with inline if not careful, but inline includes surrounding chars.
    // However, regex search is simple. To avoid double highlighting (since inline constains ${}),
    // we can rely on Monaco's z-index or just accept it.
    // Better: Match variables that are NOT inside [()] if possible, but JS regex lookbehind is limited in some envs.
    // Simple approach: Match ${...} everywhere. Typically fine.
    const varRegex = /\$\{[\s\S]*?\}/g;

    // 3. Links: @{...}
    const linkRegex = /@\{[\s\S]*?\}/g;

    const addMatches = (regex: RegExp, className: string) => {
      let match;
      // Reset lastIndex because we reuse regex
      regex.lastIndex = 0;
      while ((match = regex.exec(text)) !== null) {
        const startPos = model.getPositionAt(match.index);
        const endPos = model.getPositionAt(match.index + match[0].length);

        decorations.push({
          range: new monaco.Range(
            startPos.lineNumber,
            startPos.column,
            endPos.lineNumber,
            endPos.column,
          ),
          options: { inlineClassName: className },
        });
      }
    };

    addMatches(inlineVarRegex, 'th-highlight-inline');
    addMatches(varRegex, 'th-highlight-variable');
    addMatches(linkRegex, 'th-highlight-link');

    // Update decorations
    const oldDecorations = editor.getModel()['_thDecorations'] || [];
    const newDecorations = editor.deltaDecorations(oldDecorations, decorations);
    editor.getModel()['_thDecorations'] = newDecorations;
  }

  private injectStyles() {
    if (this._styleInjected) return;

    const style = document.createElement('style');
    style.innerHTML = `
      /* Common Chip Styles */
      .th-chip {
        display: inline-flex;
        align-items: center;
        padding: 2px 8px;
        border-radius: 12px;
        font-size: 0.85em;
        font-weight: 600;
        margin: 0 2px;
        vertical-align: middle;
        box-shadow: 0 1px 2px rgba(0,0,0,0.1);
        cursor: default;
        white-space: nowrap;
      }
      
      /* Dark Theme (Default/VS-Dark) */
      .monaco-editor.vs-dark .th-highlight-inline {
        color: #2dd4bf !important; /* Teal-400 */
        background-color: rgba(45, 212, 191, 0.15) !important;
        font-weight: bold;
      }
      .monaco-editor.vs-dark .th-highlight-variable {
        color: #9CDCFE !important; /* VS Code Blue */
        background-color: rgba(156, 220, 254, 0.15) !important;
      }
      .monaco-editor.vs-dark .th-highlight-link {
        color: #CE9178 !important; /* String Red/Brown */
        background-color: rgba(206, 145, 120, 0.15) !important;
      }

      /* Light Theme (VS) */
      .monaco-editor.vs .th-highlight-inline {
        color: #0f766e !important; /* Teal-700 */
        background-color: rgba(15, 118, 110, 0.1) !important;
        font-weight: bold;
      }
      .monaco-editor.vs .th-highlight-variable {
        color: #0000FF !important; /* Blue */
        background-color: rgba(0, 0, 255, 0.05) !important;
      }
      .monaco-editor.vs .th-highlight-link {
        color: #A31515 !important; /* VS Red */
        background-color: rgba(163, 21, 21, 0.1) !important;
      }

      /* Preview Chips (Adaptive Colors) */
      
      /* Default (Light) */
      .th-chip-inline {
        background-color: #ccfbf1; /* Teal-100 */
        color: #115e59; /* Teal-800 */
        border: 1px solid #5eead4; /* Teal-300 */
      }
      .th-chip-variable {
        background-color: #dbeafe; /* Blue-100 */
        color: #1e40af; /* Blue-800 */
        border: 1px solid #93c5fd;
      }
      .th-chip-link {
        background-color: #fee2e2; /* Red-100 */
        color: #991b1b; /* Red-800 */
        border: 1px solid #fca5a5;
      }

      /* Preview Dark Mode */
      :root.dark .th-chip-inline {
        background-color: rgba(45, 212, 191, 0.2);
        color: #99f6e4; /* Teal-200 */
        border: 1px solid rgba(45, 212, 191, 0.3);
      }
      :root.dark .th-chip-variable {
        background-color: rgba(147, 197, 253, 0.2);
        color: #bfdbfe;
        border: 1px solid rgba(147, 197, 253, 0.3);
      }
      :root.dark .th-chip-link {
        background-color: rgba(252, 165, 165, 0.2);
        color: #fecaca;
        border: 1px solid rgba(252, 165, 165, 0.3);
      }

      .monaco-editor .codelens-decoration {
        opacity: 0.8;
      }
    `;
    document.head.appendChild(style);
    this._styleInjected = true;
  }
}
