import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  CreateSosRequest,
  SosAlert,
  SosEmergencyContact,
  UpdateLocationRequest,
} from './sos.model';

// Tous les appels à MS4 (sos-service), via l'API Gateway (/api/sos et /api/emergency).
@Injectable({ providedIn: 'root' })
export class SosApi {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/sos';

  trigger(body: CreateSosRequest): Observable<SosAlert> {
    return this.http.post<SosAlert>(this.base, body);
  }

  myAlerts(): Observable<SosAlert[]> {
    return this.http.get<SosAlert[]>(`${this.base}/me`);
  }

  updateLocation(id: number, body: UpdateLocationRequest): Observable<SosAlert> {
    return this.http.put<SosAlert>(`${this.base}/${id}/location`, body);
  }

  cancel(id: number): Observable<SosAlert> {
    return this.http.put<SosAlert>(`${this.base}/${id}/cancel`, {});
  }

  resolve(id: number): Observable<SosAlert> {
    return this.http.put<SosAlert>(`${this.base}/${id}/resolve`, {});
  }

  activeAlerts(): Observable<SosAlert[]> {
    return this.http.get<SosAlert[]>(`${this.base}/active`);
  }

  allAlertsAdmin(): Observable<SosAlert[]> {
    return this.http.get<SosAlert[]>(`${this.base}/admin/all`);
  }

  // Contacts d'urgence résolus côté MS4 (MS1 prioritaire via OpenFeign, repli local si MS1 indisponible)
  emergencyContacts(): Observable<SosEmergencyContact[]> {
    return this.http.get<SosEmergencyContact[]>('/api/emergency/contacts');
  }
}
