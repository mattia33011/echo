import { Injectable, inject, signal, computed } from '@angular/core';
import { Template } from '../models/template.model';
import { ApiService } from './api.service';
import { tap } from 'rxjs/operators';
import { of } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class TemplateService {
  private api = inject(ApiService);

  // Signals
  private templatesSig = signal<Template[]>([]);
  readonly templates = computed(() => this.templatesSig());

  constructor() {
    this.refresh();
  }

  // Load all templates from API
  refresh() {
    this.api.getTemplates().subscribe({
      next: (data) => this.templatesSig.set(data),
      error: (err) => console.error('Failed to load templates', err),
    });
  }

  getAll(): Template[] {
    return this.templatesSig();
  }

  getById(id: string): Template | undefined {
    return this.templatesSig().find((t) => t.id === id);
  }

  create(template: Omit<Template, 'id' | 'createdAt' | 'updatedAt' | 'version'>) {
    // Note: We don't return the object directly anymore, but an Observable.
    // However, the component expects synchronous return or we need to update component logic.
    // For now, let's return the observable and handle subscription here for state update.

    // We'll update the component to handle async creation if needed,
    // but to keep signature compatible for now we might need a promise or just void.
    // Let's change the signature to return Observable<Template> and update components.

    return this.api.createTemplate(template).pipe(
      tap({
        next: (newTemplate) => {
          this.templatesSig.update((current) => [...current, newTemplate]);
        },
      }),
    );
  }

  update(id: string, updates: Partial<Template>) {
    return this.api.updateTemplate(id, updates).pipe(
      tap({
        next: (updatedTemplate) => {
          this.templatesSig.update((current) =>
            current.map((t) => (t.id === id ? updatedTemplate : t)),
          );
        },
      }),
    );
  }

  get(id: string) {
    const existing = this.getById(id);
    if (existing) {
      return of(existing);
    }
    return this.api.getTemplateById(id).pipe(
      tap((template) => {
        // Optimistically add to store if not present (optional, but good for cache)
        this.templatesSig.update((current) => {
          if (!current.find((t) => t.id === template.id)) {
            return [...current, template];
          }
          return current;
        });
      }),
    );
  }
}
