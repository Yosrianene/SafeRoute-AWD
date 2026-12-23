import { Injectable }       from '@angular/core';
import { HttpClient }       from '@angular/common/http';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { catchError, tap }  from 'rxjs/operators';
import { environment }      from '../../environments/environment';
import {
  Notification,
  NotificationStats,
  NotificationStatus
} from '../models/notification.models';

export interface Subscription {
  id: string;
  userId: string;
  zone: string;
  createdAt: string;
}

/** Wrapper léger autour de keycloak-js (sans keycloak-angular) */
@Injectable({ providedIn: 'root' })
export class KeycloakWrapperService {
  private kc: any = (window as any)['__keycloak'];

  get tokenParsed(): any { return this.kc?.tokenParsed; }
  get subject(): string  { return this.kc?.subject ?? ''; }

  get userName(): string {
    const t = this.tokenParsed;
    return t?.given_name ?? t?.preferred_username ?? t?.name ?? 'Utilisateur';
  }
  get userEmail(): string {
    return this.tokenParsed?.email ?? '';
  }

  logout(): void {
    if (this.kc?.logout) this.kc.logout({ redirectUri: window.location.origin });
    else window.location.reload();
  }
}

/**
 * MS7 Notification Service — Angular
 * Pas de keycloak-angular : utilise keycloak-js via KeycloakWrapperService.
 * Le Bearer token est ajouté par AuthInterceptor (voir app.config.ts).
 */
@Injectable({ providedIn: 'root' })
export class NotificationService {

  private baseUrl = environment.notificationApiUrl;  // /notifications
  private subsUrl = environment.subscriptionsUrl;    // /subscriptions

  private unreadCount$ = new BehaviorSubject<number>(0);
  unreadCount = this.unreadCount$.asObservable();

  get userName():  string { return this.auth.userName; }
  get userEmail(): string { return this.auth.userEmail; }

  constructor(
    private http: HttpClient,
    private auth: KeycloakWrapperService
  ) {}

  logout(): void { this.auth.logout(); }

  // ─────────────────────────── MS7: NOTIFICATIONS ──────────────────────────

  /** GET /notifications */
  getAll(): Observable<Notification[]> {
    return this.http.get<Notification[]>(this.baseUrl)
      .pipe(catchError(() => of([])));
  }

  /** GET /notifications/status/{status} */
  getByStatus(status: NotificationStatus): Observable<Notification[]> {
    return this.http.get<Notification[]>(`${this.baseUrl}/status/${status}`)
      .pipe(catchError(() => of([])));
  }

  /** GET /notifications/unread-count */
  refreshUnreadCount(): void {
    this.http.get<number>(`${this.baseUrl}/unread-count`)
      .pipe(catchError(() => of(0)))
      .subscribe((c: number) => this.unreadCount$.next(c));
  }

  /** PUT /notifications/{id}/read */
  markAsRead(id: string): Observable<Notification> {
    return this.http.put<Notification>(`${this.baseUrl}/${id}/read`, {})
      .pipe(tap(() => this.refreshUnreadCount()));
  }

  /** PATCH /notifications/read-all */
  markAllAsRead(): Observable<number> {
    return this.http.patch<number>(`${this.baseUrl}/read-all`, {})
      .pipe(tap(() => this.unreadCount$.next(0)));
  }

  /** PATCH /notifications/{id}/archive */
  archive(id: string): Observable<Notification> {
    return this.http.patch<Notification>(`${this.baseUrl}/${id}/archive`, {});
  }

  /** DELETE /notifications/{id} */
  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  /** GET /notifications/stats */
  getStats(): Observable<NotificationStats> {
    return this.http.get<NotificationStats>(`${this.baseUrl}/stats`)
      .pipe(catchError(() => of({
        userId: '', totalNotifications: 0, unreadCount: 0, readCount: 0,
        archivedCount: 0, routeDeviationCount: 0, incidentNearbyCount: 0,
        alertCreatedCount: 0, routeCompletedCount: 0, systemCount: 0
      })));
  }

  // ─────────────────────────── MS7: SUBSCRIPTIONS ──────────────────────────

  /** GET /subscriptions */
  getSubscriptions(): Observable<Subscription[]> {
    return this.http.get<Subscription[]>(this.subsUrl)
      .pipe(catchError(() => of([])));
  }

  /** POST /subscriptions */
  subscribe(zone: string): Observable<Subscription> {
    return this.http.post<Subscription>(this.subsUrl, { zone });
  }

  /** DELETE /subscriptions/{id} */
  unsubscribe(id: string): Observable<void> {
    return this.http.delete<void>(`${this.subsUrl}/${id}`);
  }

  // ─────────────────────────── HEALTH ──────────────────────────────────────

  checkHealth(): Observable<{ status: string }> {
    return this.http.get<{ status: string }>('http://localhost:8085/actuator/health')
      .pipe(catchError(() => of({ status: 'DOWN' })));
  }

  checkEurekaHealth(): Observable<{ status: string }> {
    return this.http.get<{ status: string }>(environment.eurekaUrl)
      .pipe(catchError(() => of({ status: 'DOWN' })));
  }

  // ─────────────────────────── HELPERS ─────────────────────────────────────

  getTypeIcon(type: string): string {
    const m: Record<string, string> = {
      SOS_ALERT: '🆘', INCIDENT_NEARBY: '🚨', RISK_ZONE: '⚠️',
      STATUS_UPDATE: '📡', ROUTE_DEVIATION: '⚠️',
      ALERT_CREATED: '🔔', ROUTE_COMPLETED: '✅', SYSTEM: 'ℹ️'
    };
    return m[type] ?? '🔔';
  }

  getTypeLabel(type: string): string {
    const m: Record<string, string> = {
      SOS_ALERT: 'SOS Alerte', INCIDENT_NEARBY: 'Incident proche',
      RISK_ZONE: 'Zone à risque', STATUS_UPDATE: 'Mise à jour',
      ROUTE_DEVIATION: 'Déviation', ALERT_CREATED: 'Alerte créée',
      ROUTE_COMPLETED: 'Trajet terminé', SYSTEM: 'Système'
    };
    return m[type] ?? type;
  }

  getPriorityColor(p: string): string {
    const m: Record<string, string> = {
      LOW: '#6c757d', NORMAL: '#3b82f6', HIGH: '#f59e0b', CRITICAL: '#ef4444'
    };
    return m[p] ?? '#3b82f6';
  }

  getRelativeTime(d?: string): string {
    if (!d) return '';
    const mins = Math.floor((Date.now() - new Date(d).getTime()) / 60000);
    if (mins < 1)  return 'À l\'instant';
    if (mins < 60) return `Il y a ${mins} min`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24)  return `Il y a ${hrs} h`;
    return `Il y a ${Math.floor(hrs / 24)} j`;
  }
}
