import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, retry, throwError, timer } from 'rxjs';
import { CONFIG } from './config';

export type TypeCible = 'INCIDENT' | 'ROUTE' | 'ZONE';

export interface Feedback {
  id: number;
  userId: string;
  typeCible: TypeCible;
  cibleId: string;
  note: number;
  commentaire: string | null;
  date: string;
}

/** Format Spring Data « VIA_DTO » : { content, page: { size, number, totalElements, totalPages } } */
export interface Page<T> {
  content: T[];
  page: { size: number; number: number; totalElements: number; totalPages: number };
}

export interface Stats {
  typeCible: TypeCible | null;
  cibleId: string;
  moyenne: number;
  nombre: number;
  repartition: Record<string, number>;
}

/** Appels du MS6 Feedback, toujours via l'API Gateway : /api/feedbacks */
@Injectable({ providedIn: 'root' })
export class FeedbackService {
  private readonly http = inject(HttpClient);
  private readonly url = `${CONFIG.gatewayUrl}/api/feedbacks`;

  list(typeCible?: TypeCible | '', cibleId?: string): Observable<Page<Feedback>> {
    let params = new HttpParams().set('size', 100).set('sort', 'date,desc');
    if (typeCible) params = params.set('typeCible', typeCible);
    if (cibleId) params = params.set('cibleId', cibleId);
    return this.http.get<Page<Feedback>>(this.url, { params }).pipe(reessayer());
  }

  get(id: number): Observable<Feedback> {
    return this.http.get<Feedback>(`${this.url}/${id}`);
  }

  create(body: { typeCible: TypeCible; cibleId: string; note: number; commentaire: string }): Observable<Feedback> {
    return this.http.post<Feedback>(this.url, body);
  }

  update(id: number, body: { note: number; commentaire: string }): Observable<Feedback> {
    return this.http.put<Feedback>(`${this.url}/${id}`, body);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  stats(cibleId: string, typeCible?: TypeCible | ''): Observable<Stats> {
    let params = new HttpParams().set('cibleId', cibleId);
    if (typeCible) params = params.set('typeCible', typeCible);
    return this.http.get<Stats>(`${this.url}/stats`, { params }).pipe(reessayer());
  }
}

/**
 * Juste après le démarrage, la Gateway peut répondre 503 tant qu'elle n'a pas encore
 * récupéré l'adresse du MS6 auprès d'Eureka (jusqu'à 30 s) : on réessaie toutes les 3 s.
 */
function reessayer<T>() {
  return retry<T>({
    count: 10,
    delay: (e: HttpErrorResponse) => (e.status === 503 || e.status === 0 ? timer(3000) : throwError(() => e)),
  });
}

/** Message lisible à partir d'une erreur Problem Details du MS6 (title, detail, errors). */
export function messageErreur(e: unknown): string {
  if (!(e instanceof HttpErrorResponse)) return 'Erreur inattendue.';
  if (e.status === 0) return 'Service indisponible. Réessayez dans un instant.';
  if (e.status === 401) return 'Session expirée : reconnectez-vous.';
  const pd = e.error ?? {};
  const champs = pd.errors ? ' ' + Object.entries(pd.errors).map(([k, v]) => `${k} : ${v}`).join(' ; ') : '';
  const msg = String(pd.detail ?? pd.title ?? e.statusText);
  return msg.charAt(0).toUpperCase() + msg.slice(1) + champs;
}
