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
  createdAt: number;
  updatedAt: number;
}
