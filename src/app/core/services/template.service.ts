import { HttpClient, httpResource } from '@angular/common/http';
import { Injectable, computed, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { NewTemplate, Template } from '../models/template.model';

const API = '/api/templates';

@Injectable({ providedIn: 'root' })
export class TemplateService {
  private readonly http = inject(HttpClient);
  private readonly resource = httpResource<Template[]>(() => API);

  readonly templates = computed(() => (this.resource.hasValue() ? this.resource.value() : []));
  readonly isLoading = this.resource.isLoading;
  readonly error = this.resource.error;

  reload() {
    this.resource.reload();
  }

  async create(template: NewTemplate): Promise<Template> {
    const created = await firstValueFrom(this.http.post<Template>(API, template));
    this.patch((list) => [...list, created]);
    return created;
  }

  async update(id: string, changes: Partial<Template>): Promise<Template> {
    const updated = await firstValueFrom(this.http.put<Template>(`${API}/${id}`, changes));
    this.patch((list) => list.map((t) => (t.id === id ? updated : t)));
    return updated;
  }

  /** Applies a change locally, or refetches when the list never loaded. */
  private patch(change: (list: Template[]) => Template[]) {
    if (this.resource.hasValue()) {
      this.resource.set(change(this.resource.value()));
    } else {
      this.resource.reload();
    }
  }
}
