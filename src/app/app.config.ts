import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { provideClientHydration } from '@angular/platform-browser';
import { provideHttpClient } from '@angular/common/http';
import { CARTO_BASEMAPS_KEY } from './carto-live-map/carto-live-map';


export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes), provideClientHydration(),provideHttpClient(),
    { provide: CARTO_BASEMAPS_KEY, useValue: "base_map_key_here" }
  ]
};
