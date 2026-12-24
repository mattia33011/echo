import { Template, newTemplate, parseImport, parseTemplateFile } from '../models/template.model';
import { compareInputs, findInputs } from '../thymeleaf/inputs';
import { exportFormats, exportTemplate } from './export';
import { htmlToText } from './plain-text';

const CONTENT = '<h1>Hi [[${user.name}]]</h1>';
const template: Template = {
  ...newTemplate('Order / shipped', 'HTML', CONTENT),
  id: 'a',
  version: '1.2.0',
  draft: '<p>WIP</p>',
  createdAt: '',
  updatedAt: '',
};

describe('exportTemplate', () => {
  it('exports the HTML as it is', () => {
    expect(exportTemplate(template, 'HTML')).toMatchObject({
      name: 'Order_shipped_v1.2.0.html',
      body: '<h1>Hi [[${user.name}]]</h1>',
    });
  });

  it('exports JSON that can be imported again, without the draft', () => {
    const { body } = exportTemplate(template, 'JSON');
    expect(JSON.parse(body)).not.toHaveProperty('draft');
    expect(parseTemplateFile(body)).toEqual(newTemplate('Order / shipped', 'HTML', CONTENT));
  });

  it('exports the draft when asked to', () => {
    expect(exportTemplate(template, 'TXT', '<p>WIP</p>')).toMatchObject({
      name: 'Order_shipped_v1.2.0_draft.txt',
      body: 'WIP',
    });
  });

  it('offers HTML only for HTML templates', () => {
    expect(exportFormats({ type: 'TEXT' })).toEqual(['TXT', 'JSON']);
  });
});

describe('htmlToText', () => {
  it('keeps the structure, links and expressions', () => {
    const html = `<head><title>T</title></head><h1>Hi <b th:text="\${user.name}">you</b></h1>
      <p>See <a href="https://x.example">the site</a> or <a th:href="@{/reset}">reset</a>.</p>
      <ul><li th:each="i : \${items}">[[\${i.name}]]</li></ul>
      <p th:if="\${note != null}">Note</p>`.replaceAll('\\$', '$');
    expect(htmlToText(html)).toBe(
      [
        'Hi [[${user.name}]]',
        'See the site (https://x.example) or reset ([[@{/reset}]]).',
        '[# th:each="i : ${items}"]- [[${i.name}]][/]',
        '[# th:if="${note != null}"]Note[/]',
      ].join('\n\n'),
    );
  });
});

describe('findInputs', () => {
  it('lists the data a template needs, without loop variables, literals and utilities', () => {
    expect(
      findInputs(
        `<p th:if="\${!#strings.isEmpty(order.note)}">[[\${user.name ?: 'there'}]]</p>
         <i th:each="item, s : \${order.items}" th:text="\${item.name + s.index}"></i>
         <a th:href="@{\${order.url}}">[[\${total > 0 and true}]]</a>`.replaceAll('\\$', '$'),
      ),
    ).toEqual(['order.items', 'order.note', 'order.url', 'total', 'user.name']);
  });

  it('compares two versions', () => {
    expect(compareInputs('${a.b} ${c}', '${c} ${d}')).toEqual({ added: ['d'], removed: ['a.b'] });
  });
});

describe('parseImport', () => {
  it('reads HTML and text files as they are', () => {
    expect(parseImport('news.html', '<p>A</p>')).toEqual(newTemplate('news', 'HTML', '<p>A</p>'));
    expect(parseImport('sms.txt', 'Hi')).toEqual(newTemplate('sms', 'TEXT', 'Hi'));
    expect(() => parseImport('x.html', ' ')).toThrow();
    expect(() => parseImport('x.json', '<p>')).toThrow();
  });
});
