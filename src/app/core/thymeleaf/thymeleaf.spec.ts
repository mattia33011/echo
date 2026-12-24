import { findExpressions } from './expressions';
import { renderPreview } from './preview';

const HTML = { type: 'HTML', renderEngine: 'THYMELEAF' } as const;
const parse = (html: string) => new DOMParser().parseFromString(html, 'text/html');

describe('findExpressions', () => {
  it('finds each expression once, with its position', () => {
    const text = 'Hi [(${a.b})] [[${c}]] ${d} @{/e}';
    const found = findExpressions(text);
    expect(found.map((e) => [e.kind, e.name])).toEqual([
      ['inline', 'a.b'],
      ['inline', 'c'],
      ['variable', 'd'],
      ['link', '/e'],
    ]);
    for (const e of found) expect(text.slice(e.start, e.end)).toBe(e.source);
  });
});

describe('renderPreview', () => {
  it('turns expressions in text into chips', () => {
    const doc = parse(renderPreview(HTML, '<h1>Hi [(${name})]!</h1>'));
    expect(doc.querySelector('h1')!.textContent).toBe('Hi name!');
    expect(doc.querySelector('h1 .echo-chip-inline')!.textContent).toBe('name');
  });

  it('leaves expressions in attributes alone', () => {
    const doc = parse(renderPreview(HTML, '<p>Click <a href="@{/reset}">here</a>.</p>'));
    expect(doc.querySelector('a')!.getAttribute('href')).toBe('@{/reset}');
    expect(doc.body.textContent).toBe('Click here.');
  });

  it('shows plain text literally', () => {
    const doc = parse(renderPreview({ type: 'TEXT', renderEngine: 'NONE' }, '<b>${x}</b>'));
    expect(doc.querySelector('b')).toBeNull();
    expect(doc.querySelector('pre')!.textContent).toBe('<b>${x}</b>');
  });
});
