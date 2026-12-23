import { HttpErrorResponse } from '@angular/common/http';

// Transforme une erreur d'appel en message lisible contenant le code HTTP.
// MS1 renvoie { status, message } : on affiche son message quand il existe.
export function httpErrorMessage(err: unknown): string {
  if (!(err instanceof HttpErrorResponse)) {
    return 'Erreur inattendue dans l’application.';
  }
  const fromServer = err.error?.message;
  const detail =
    typeof fromServer === 'string' && fromServer ? fromServer : defaultMessage(err.status);
  return `Erreur HTTP ${err.status} : ${detail}`;
}

function defaultMessage(status: number): string {
  switch (status) {
    case 0:
      return 'serveur injoignable.';
    case 400:
      return 'données envoyées invalides.';
    case 401:
      return 'session expirée ou token refusé, reconnectez-vous.';
    case 403:
      return 'accès refusé.';
    case 404:
      return 'ressource introuvable.';
    case 409:
      return 'cette donnée existe déjà.';
    case 500:
    case 502:
    case 503:
    case 504:
      return 'service indisponible (vérifiez l’API Gateway et le microservice).';
    default:
      return 'réponse inattendue du serveur.';
  }
}
