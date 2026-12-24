import { Injectable } from '@angular/core';
import { APP_URL } from './config';
import { keycloak } from './keycloak';

/** Informations de l'utilisateur connecté, lues dans le token Keycloak. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  isLoggedIn(): boolean {
    return !!keycloak.authenticated;
  }

  token(): string | undefined {
    return keycloak.token;
  }

  username(): string {
    return (keycloak.tokenParsed?.['preferred_username'] as string) ?? '';
  }

  /** sub du token = identifiant Keycloak, enregistré comme userId dans chaque avis. */
  userId(): string {
    return keycloak.tokenParsed?.sub ?? '';
  }

  roles(): string[] {
    return ((keycloak.tokenParsed?.['realm_access'] as { roles?: string[] })?.roles ?? []) as string[];
  }

  isAdmin(): boolean {
    return this.roles().includes('ADMIN');
  }

  login(): void {
    keycloak.login({ redirectUri: APP_URL + '/' });
  }

  logout(): void {
    keycloak.logout({ redirectUri: APP_URL + '/' });
  }
}
