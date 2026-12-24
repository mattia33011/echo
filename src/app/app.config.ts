import { provideHttpClient } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding, withRouterConfig } from '@angular/router';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      // Keeps the browser history right when the unsaved-changes guard cancels a "Back".
      withRouterConfig({ canceledNavigationResolution: 'computed' }),
    ),
    provideHttpClient(),
  ],
};
