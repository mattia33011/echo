const BLOCK_TAGS = new Set(
  'address article blockquote center div footer form h1 h2 h3 h4 h5 h6 header li main ol p pre section table tr ul'.split(
    ' ',
  ),
);
const PARAGRAPH_TAGS = new Set('blockquote h1 h2 h3 h4 h5 h6 ol p table ul'.split(' '));
const SKIPPED = new Set(['head', 'script', 'style', 'title', 'template']);
const LOGIC = ['th:unless', 'th:if', 'th:each']; // Innermost first.

/**
 * Turns an HTML template into its plain-text version. Expressions stay live: attributes become the
 * matching syntax of Thymeleaf's TEXT mode, e.g. `[# th:if="${gift}"]…[/]`.
 */
export function htmlToText(html: string): string {
  const { body } = new DOMParser().parseFromString(html, 'text/html');
  return textOf(body)
    .replace(/[ \t]*\n[ \t]*/g, '\n')
    .replace(/ {2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function textOf(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return (node.textContent ?? '').replace(/\s+/g, ' ');
  if (!(node instanceof Element)) return '';
  const tag = node.localName;
  if (SKIPPED.has(tag)) return '';
  if (tag === 'br') return '\n';
  if (tag === 'hr') return '\n---\n';

  let text = contentOf(node, tag);
  if (tag === 'a') text = withLink(text, node.getAttribute('th:href') ?? node.getAttribute('href'));
  if (tag === 'td' || tag === 'th') text = ` ${text} `;
  if (tag === 'li') text = `- ${text.trim()}`;
  for (const name of LOGIC) {
    const value = node.getAttribute(name);
    if (value !== null) text = `[# ${name}="${value.replaceAll('"', '&quot;')}"]${text}[/]`;
  }
  const edge = PARAGRAPH_TAGS.has(tag) ? '\n\n' : BLOCK_TAGS.has(tag) ? '\n' : '';
  return edge + text + edge;
}

function contentOf(element: Element, tag: string): string {
  const escaped = element.getAttribute('th:text');
  if (escaped !== null) return inline(escaped);
  const unescaped = element.getAttribute('th:utext');
  if (unescaped !== null) return `[(${unescaped})]`;
  if (tag === 'img') {
    const alt = element.getAttribute('th:alt');
    return alt !== null ? inline(alt) : (element.getAttribute('alt') ?? '');
  }
  return Array.from(element.childNodes, textOf).join('');
}

function withLink(text: string, href: string | null): string {
  if (!href || href.startsWith('#')) return text;
  const url = /^[@$]\{/.test(href) ? inline(href) : href.replace(/^(mailto|tel):/, '');
  return !text.trim() || text.trim() === url ? url : `${text} (${url})`;
}

const inline = (expression: string) => `[[${expression}]]`;
