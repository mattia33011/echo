import { parseTemplateFile } from './template.model';
import { nextVersion } from './version';

describe('nextVersion', () => {
  it('increments one part and resets the lower ones', () => {
    expect(nextVersion('1.2.3', 'PATCH')).toBe('1.2.4');
    expect(nextVersion('1.2.3', 'MINOR')).toBe('1.3.0');
    expect(nextVersion('1.2.3', 'MAJOR')).toBe('2.0.0');
  });
});

describe('parseTemplateFile', () => {
  it('reads a template and derives the missing fields', () => {
    expect(parseTemplateFile('{"name":" A ","content":"x","type":"TEXT"}')).toEqual({
      name: 'A',
      content: 'x',
      type: 'TEXT',
      syntax: 'TXT',
      renderEngine: 'NONE',
    });
  });

  it('accepts empty content, which Echo itself can export', () => {
    expect(parseTemplateFile('{"name":"A","content":""}').content).toBe('');
  });

  it.each(['{', 'null', '[]', '{"name":"A"}', '{"name":"A","content":"x","type":"PDF"}'])(
    'rejects %s',
    (json) => expect(() => parseTemplateFile(json)).toThrow(),
  );
});
