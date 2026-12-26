import { ApplicationConfig } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { bootstrapApplication } from '@angular/platform-browser';
import { AppComponent }  from './app/app.component';
import { environment }   from './environments/environment';
import Keycloak from 'keycloak-js';

/**
 * Initialise Keycloak (keycloak-js) avant le démarrage d'Angular.
 * Stocke l'instance dans window['__keycloak'] pour que KeycloakWrapperService
 * puisse y accéder sans injection — évite la dépendance keycloak-angular.
 */
const ENABLE_KEYCLOAK = true; // Keycloak actif pour l'intégration globale

async function initKeycloak(): Promise<void> {
  if (!ENABLE_KEYCLOAK) {
    return;
  }

  const kc = new Keycloak({
    url:      environment.keycloak.url,
    realm:    environment.keycloak.realm,
    clientId: environment.keycloak.clientId
  });

  try {
    await kc.init({
      onLoad:           'check-sso',   // ne force pas le login — app accessible sans Keycloak
      checkLoginIframe: false,
      silentCheckSsoRedirectUri: window.location.origin + '/silent-check-sso.html'
    });
  } catch (err) {
    console.warn('[Keycloak] Init failed (dev mode — continuing without auth)', err);
  }

  (window as any)['__keycloak'] = kc;
}

const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient()
  ]
};

initKeycloak().then(() =>
  bootstrapApplication(AppComponent, appConfig)
    .catch((err: unknown) => console.error(err))
);
