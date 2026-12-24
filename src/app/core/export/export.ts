import { Template } from '../models/template.model';
import { htmlToText } from './plain-text';

export type ExportFormat = 'JSON' | 'HTML' | 'TXT';

export interface ExportFile {
  name: string;
  mime: string;
  body: string;
}

export function exportFormats(template: Pick<Template, 'type'>): ExportFormat[] {
  return template.type === 'HTML' ? ['HTML', 'TXT', 'JSON'] : ['TXT', 'JSON'];
}

/** Builds the file for a template. With `draft`, that content is exported instead of the version. */
export function exportTemplate(
  template: Template,
  format: ExportFormat,
  draft?: string,
): ExportFile {
  const content = draft ?? template.content;
  const suffix = draft === undefined ? '' : '_draft';
  const name = `${template.name.replace(/[\s/\\:*?"<>|]+/g, '_')}_v${template.version}${suffix}`;
  switch (format) {
    case 'HTML':
      return { name: `${name}.html`, mime: 'text/html', body: content };
    case 'TXT':
      return {
        name: `${name}.txt`,
        mime: 'text/plain',
        body: template.type === 'HTML' ? htmlToText(content) : content,
      };
    case 'JSON': {
      // The draft is internal to Echo: the file keeps the shape it always had.
      const { draft: _, ...exported } = template;
      return {
        name: `${name}.json`,
        mime: 'application/json',
        body: JSON.stringify({ ...exported, content }, null, 2),
      };
    }
  }
}

export function download({ name, mime, body }: ExportFile) {
  const url = URL.createObjectURL(new Blob([body], { type: `${mime};charset=utf-8` }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}
