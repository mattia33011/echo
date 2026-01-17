export type TemplateType = 'HTML' | 'TEXT';
export type TemplateSyntax = 'HTML' | 'TXT';

export interface Template {
  id: string;
  name: string;
  content: string;
  type: TemplateType;
  syntax: TemplateSyntax;
  version: string;
  createdAt: number;
  updatedAt: number;
}