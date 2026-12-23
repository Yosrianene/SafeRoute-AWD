import Keycloak from 'keycloak-js';
import { KEYCLOAK } from './config';

export const keycloak = new Keycloak({ url: KEYCLOAK.url, realm: KEYCLOAK.realm, clientId: KEYCLOAK.clientId });

/** Lancé au démarrage de l'application : récupère la session Keycloak si elle existe. */
export function initKeycloak(): Promise<boolean> {
  return keycloak
    .init({ onLoad: 'check-sso', checkLoginIframe: false, pkceMethod: 'S256' })
    .then((authenticated) => {
      keycloak.onTokenExpired = () => {
        keycloak.updateToken(30).catch(() => keycloak.login());
      };
      return authenticated;
    })
    .catch(() => false);
}
