import { CanActivateFn } from '@angular/router';
import { keycloak } from './keycloak';
import { APP_URL } from './config';

export const authGuard: CanActivateFn = () => {
  if (keycloak.authenticated) return true;
  keycloak.login({ redirectUri: APP_URL + '/app/dashboard' });
  return false;
};
