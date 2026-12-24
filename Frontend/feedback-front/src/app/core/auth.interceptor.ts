import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';

/**
 * Ajoute « Authorization: Bearer <token> » aux appels du back (/api, /feedback-service).
 * Réponse 401 (session expirée) : retour à la page de connexion Keycloak.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const token = auth.token();
  const versLeBack = req.url.startsWith('/api') || req.url.startsWith('/feedback-service');
  const requete = token && versLeBack ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
  return next(requete).pipe(
    catchError((e: HttpErrorResponse) => {
      if (e.status === 401 && req.url.startsWith('/api')) auth.login();
      return throwError(() => e);
    }),
  );
};
