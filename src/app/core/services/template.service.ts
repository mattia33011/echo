import { Injectable, signal, computed } from '@angular/core';
import { Template } from '../models/template.model';

@Injectable({
  providedIn: 'root',
})
export class TemplateService {
  private STORAGE_KEY = 'echo_templates';

  // Signals
  private templatesSig = signal<Template[]>([]);
  readonly templates = computed(() => this.templatesSig());

  constructor() {
    this.loadTemplates();
  }

  private loadTemplates() {
    const data = localStorage.getItem(this.STORAGE_KEY);
    if (data) {
      try {
        this.templatesSig.set(JSON.parse(data));
      } catch (e) {
        console.error('Failed to parse templates', e);
        this.templatesSig.set([]);
      }
    }
  }

  private saveTemplates(templates: Template[]) {
    this.templatesSig.set(templates);
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(templates));
  }

  getAll(): Template[] {
    return this.templatesSig();
  }

  getById(id: string): Template | undefined {
    return this.templatesSig().find((t) => t.id === id);
  }

  create(template: Omit<Template, 'id' | 'createdAt' | 'updatedAt' | 'version'>): Template {
    const newTemplate: Template = {
      ...template,
      id: crypto.randomUUID(),
      version: '1.0.0', // Initial version
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    const current = this.templatesSig();
    this.saveTemplates([...current, newTemplate]);
    return newTemplate;
  }

  update(id: string, updates: Partial<Template>): Template {
    const current = this.templatesSig();
    const index = current.findIndex((t) => t.id === id);
    if (index === -1) throw new Error('Template not found');

    const updatedTemplate = {
      ...current[index],
      ...updates,
      updatedAt: Date.now(),
    };

    const newTemplates = [...current];
    newTemplates[index] = updatedTemplate;
    this.saveTemplates(newTemplates);
    return updatedTemplate;
  }

  delete(id: string) {
    const current = this.templatesSig();
    this.saveTemplates(current.filter((t) => t.id !== id));
  }
}
