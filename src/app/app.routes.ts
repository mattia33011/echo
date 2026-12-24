import { Routes } from '@angular/router';
import type { Editor } from './features/editor/editor';

export const routes: Routes = [
  {
    path: '',
    title: 'Templates · Echo',
    loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard),
  },
  {
    path: 'editor/:id',
    title: 'Editor · Echo',
    loadComponent: () => import('./features/editor/editor').then((m) => m.Editor),
    canDeactivate: [(editor: Editor) => editor.canLeave()],
  },
  { path: '**', redirectTo: '' },
];
