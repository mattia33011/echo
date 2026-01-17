import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Template } from '../models/template.model';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly API_URL = '/api'; // Base URL (proxy or real)

  getTemplates(): Observable<Template[]> {
    return this.http.get<Template[]>(`${this.API_URL}/templates`);
  }

  getTemplateById(id: string): Observable<Template> {
    return this.http.get<Template>(`${this.API_URL}/templates/${id}`);
  }

  createTemplate(
    template: Omit<Template, 'id' | 'createdAt' | 'updatedAt' | 'version'>,
  ): Observable<Template> {
    return this.http.post<Template>(`${this.API_URL}/templates`, template);
  }

  updateTemplate(id: string, updates: Partial<Template>): Observable<Template> {
    return this.http.put<Template>(`${this.API_URL}/templates/${id}`, updates);
  }

}
