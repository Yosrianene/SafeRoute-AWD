import { APP_URL } from '../../config';
import { keycloak } from '../../keycloak';

// Réutilise l'authentification Keycloak existante : rien de nouveau ici
const redirectUri = APP_URL + '/app/dashboard';

export function login(): void {
  keycloak.login({ redirectUri });
}

export function register(): void {
  keycloak.register({ redirectUri });
}

export function isLoggedIn(): boolean {
  return !!keycloak.authenticated;
}
