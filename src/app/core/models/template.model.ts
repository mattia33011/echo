export type TemplateType = 'HTML' | 'TEXT';
export type TemplateSyntax = 'HTML' | 'TXT';
export type RenderEngine = 'THYMELEAF' | 'NONE';

export interface Template {
  id: string;
  name: string;
  content: string;
  type: TemplateType;
  syntax: TemplateSyntax;
  renderEngine: RenderEngine;
  version: string;
  /**
   * Work in progress on top of `content`. It has no version: `content` stays what was last saved
   * as one, so whoever reads the template from the API is not affected by a draft.
   */
  draft?: string | null;
  /** ISO 8601 timestamps, as sent by the API. */
  createdAt: string;
  updatedAt: string;
}

export type NewTemplate = Pick<Template, 'name' | 'content' | 'type' | 'syntax' | 'renderEngine'>;

/** Fills in the syntax and render engine that go with a template type. */
export function newTemplate(name: string, type: TemplateType, content: string): NewTemplate {
  return type === 'HTML'
    ? { name, type, content, syntax: 'HTML', renderEngine: 'THYMELEAF' }
    : { name, type, content, syntax: 'TXT', renderEngine: 'NONE' };
}

/** Parses an exported template. Throws an Error with a user-facing message if it is not valid. */
export function parseTemplateFile(json: string): NewTemplate {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    throw new Error('This file is not valid JSON.');
  }
  const {
    name,
    content,
    type = 'HTML',
    renderEngine,
  } = (data ?? {}) as Partial<Record<keyof Template, unknown>>;
  if (typeof name !== 'string' || !name.trim()) {
    throw new Error('The file has no template name.');
  }
  if (typeof content !== 'string') {
    throw new Error('The file has no template content.');
  }
  if (type !== 'HTML' && type !== 'TEXT') {
    throw new Error('The template type must be HTML or TEXT.');
  }
  const template = newTemplate(name.trim(), type, content);
  return renderEngine === 'NONE' ? { ...template, renderEngine } : template;
}

/** Reads a file to import: Echo's JSON, or the bare content as .html or .txt. */
export function parseImport(fileName: string, text: string): NewTemplate {
  const [, name, extension] = /^(.*)\.(html?|txt)$/i.exec(fileName) ?? [];
  if (!extension) return parseTemplateFile(text);
  if (!text.trim()) throw new Error('This file is empty.');
  return newTemplate(name || 'Untitled', /^h/i.test(extension) ? 'HTML' : 'TEXT', text);
}
