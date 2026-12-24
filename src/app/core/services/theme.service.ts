import { DOCUMENT, Injectable, effect, inject, signal } from '@angular/core';

const STORAGE_KEY = 'theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly _isDark = signal(initialTheme());
  readonly isDark = this._isDark.asReadonly();

  constructor() {
    effect(() => {
      this.document.documentElement.style.colorScheme = this._isDark() ? 'dark' : 'light';
    });
  }

  toggle() {
    this._isDark.update((dark) => !dark);
    localStorage.setItem(STORAGE_KEY, this._isDark() ? 'dark' : 'light');
  }
}

function initialTheme(): boolean {
  const saved = localStorage.getItem(STORAGE_KEY);
  return saved ? saved === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
}
