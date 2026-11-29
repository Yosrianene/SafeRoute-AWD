import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';

/**
 * Ajoute « Authorization: Bearer <token> » à chaque appel de la Gateway.
 * Si la Gateway répond 401 (token expiré, ou Keycloak redémarré), retour à l'écran de connexion.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const token = auth.token();
  return next(token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req).pipe(
    catchError((e: HttpErrorResponse) => {
      if (e.status === 401 && !req.url.includes('/actuator/')) {
        auth.logout();
        router.navigate(['/login']);
      }
      return throwError(() => e);
    }),
  );
};
