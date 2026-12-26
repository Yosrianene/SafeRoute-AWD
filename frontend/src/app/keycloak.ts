import Keycloak from 'keycloak-js';
import { KEYCLOAK } from './config';

export const keycloak = new Keycloak({ url: KEYCLOAK.url, realm: KEYCLOAK.realm, clientId: KEYCLOAK.clientId });

export function initKeycloak(): Promise<boolean> {
  return keycloak
    .init({ onLoad: 'check-sso', checkLoginIframe: false, pkceMethod: 'S256' })
    .then((authenticated) => {
      keycloak.onTokenExpired = () => { keycloak.updateToken(30).catch(() => keycloak.login()); };
      return authenticated;
    });
}

export function userRoles(): string[] {
  return ((keycloak.tokenParsed?.['realm_access'] as any)?.roles ?? []) as string[];
}
export function isAdmin(): boolean { return userRoles().includes('ADMIN'); }
export function username(): string { return (keycloak.tokenParsed?.['preferred_username'] as string) ?? ''; }
