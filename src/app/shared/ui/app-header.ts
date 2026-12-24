import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ThemeService } from '../../core/services/theme.service';
import { Icon } from './icon';

/** Top bar shared by every page. Page-specific content and actions are projected. */
@Component({
  selector: 'app-header',
  imports: [RouterLink, Icon],
  host: { class: 'block shrink-0 border-b border-line bg-surface' },
  template: `
    <header class="flex min-h-12 items-center gap-2 px-3">
      <a routerLink="/" class="flex items-center gap-2 rounded-md px-1 py-1 font-semibold">
        <span class="mark" aria-hidden="true"></span>
        <span class="max-sm:sr-only">Echo</span>
      </a>
      <ng-content />
      <button
        type="button"
        class="btn btn-icon shrink-0"
        [attr.aria-label]="label()"
        [title]="label()"
        (click)="theme.toggle()"
      >
        <app-icon [name]="theme.isDark() ? 'sun' : 'moon'" />
      </button>
    </header>
  `,
  styles: `
    .mark {
      width: 1.75rem;
      height: 1.75rem;
      background: var(--color-accent);
      mask: url('/echo-logo-black.png') center / contain no-repeat;
    }
  `,
})
export class AppHeader {
  protected readonly theme = inject(ThemeService);

  protected label() {
    return this.theme.isDark() ? 'Use light theme' : 'Use dark theme';
  }
}
