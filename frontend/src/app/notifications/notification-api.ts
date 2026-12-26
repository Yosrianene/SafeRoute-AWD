import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Abonnement, Notification } from './notification.model';

// Tous les appels à MS7 (notification-service), via l'API Gateway.
@Injectable({ providedIn: 'root' })
export class NotificationApi {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/notifications';
  private readonly abonnements = '/api/subscriptions';

  list(): Observable<Notification[]> {
    return this.http.get<Notification[]>(this.base);
  }

  lire(id: string): Observable<Notification> {
    return this.http.put<Notification>(`${this.base}/${id}/read`, null);
  }

  toutLire(): Observable<number> {
    return this.http.patch<number>(`${this.base}/read-all`, null);
  }

  archiver(id: string): Observable<Notification> {
    return this.http.patch<Notification>(`${this.base}/${id}/archive`, null);
  }

  supprimer(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }

  mesAbonnements(): Observable<Abonnement[]> {
    return this.http.get<Abonnement[]>(this.abonnements);
  }

  suivre(zone: string): Observable<Abonnement> {
    return this.http.post<Abonnement>(this.abonnements, { zone });
  }

  nePlusSuivre(id: string): Observable<void> {
    return this.http.delete<void>(`${this.abonnements}/${id}`);
  }
}
