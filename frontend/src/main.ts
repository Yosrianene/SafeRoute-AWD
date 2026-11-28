import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { initKeycloak } from './app/keycloak';

initKeycloak().then(() => bootstrapApplication(App, appConfig)).catch((e) => console.error(e));
