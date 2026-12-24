import { Template } from '../models/template.model';
import { findExpressions } from './expressions';

// The preview is always light: it shows the message as a recipient would get it.
const PREVIEW_CSS = `
  :root { color-scheme: light; background: #fff; }
  body { font-family: system-ui, sans-serif; line-height: 1.5; }
  a { pointer-events: none; }
  pre.echo-text { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; font: inherit; }
  .echo-chip { padding: 0 .35em; border-radius: .25em; font: 500 .85em ui-monospace, monospace; }
  .echo-chip-inline { background: #dcebea; color: #1c4f4d; }
  .echo-chip-variable { background: #e0ecf9; color: #1a4d88; }
  .echo-chip-link { background: #f8e6da; color: #7d360b; }
`;

/** Builds the document shown in the sandboxed preview iframe. */
export function renderPreview(
  template: Pick<Template, 'type' | 'renderEngine'>,
  content: string,
): string {
  const isHtml = template.type === 'HTML';
  const doc = new DOMParser().parseFromString(isHtml ? content : '', 'text/html');
  if (!isHtml) {
    const pre = doc.createElement('pre');
    pre.className = 'echo-text';
    pre.textContent = content;
    doc.body.append(pre);
  } else if (template.renderEngine === 'THYMELEAF') {
    replaceExpressions(doc);
  }
  const style = doc.createElement('style');
  style.textContent = PREVIEW_CSS;
  // First, so that the template's own styles take precedence.
  doc.head.prepend(style);
  return `<!doctype html>${doc.documentElement.outerHTML}`;
}

/** Only text nodes change: an expression in an attribute (href="@{/reset}") must stay as it is. */
function replaceExpressions(doc: Document) {
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    if (!node.parentElement?.closest('script, style')) nodes.push(node);
  }
  for (const node of nodes) {
    const text = node.data;
    const parts: (string | Node)[] = [];
    let position = 0;
    for (const { kind, name, start, end } of findExpressions(text)) {
      const chip = doc.createElement('span');
      chip.className = `echo-chip echo-chip-${kind}`;
      chip.textContent = name;
      parts.push(text.slice(position, start), chip);
      position = end;
    }
    if (parts.length) node.replaceWith(...parts, text.slice(position));
  }
}
