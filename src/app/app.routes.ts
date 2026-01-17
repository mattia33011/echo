import { Routes } from '@angular/router';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { EditorComponent } from './features/editor/editor.component';

export const routes: Routes = [
  { path: '', component: DashboardComponent },
  { path: 'editor/:id', component: EditorComponent },
  { path: '**', redirectTo: '' },
];
