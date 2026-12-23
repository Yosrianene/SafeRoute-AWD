import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Incident, IncidentRequest } from './incident.model';

// Tous les appels à MS2 (incident-service), via l'API Gateway.
@Injectable({ providedIn: 'root' })
export class IncidentApi {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/incidents';

  list(): Observable<Incident[]> {
    return this.http.get<Incident[]>(this.base);
  }

  create(body: IncidentRequest): Observable<Incident> {
    return this.http.post<Incident>(this.base, body);
  }

  validate(id: number): Observable<Incident> {
    return this.http.put<Incident>(`${this.base}/${id}/validate`, null);
  }

  reject(id: number): Observable<Incident> {
    return this.http.put<Incident>(`${this.base}/${id}/reject`, null);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }

  // Par défaut, MS2 ne renvoie que les incidents validés : on demande tous les statuts
  nearby(lat: number, lng: number, radius: number): Observable<Incident[]> {
    const params = new HttpParams()
      .set('lat', lat)
      .set('lng', lng)
      .set('radius', radius)
      .set('status', 'EN_ATTENTE,VALIDE,REJETE');
    return this.http.get<Incident[]>(`${this.base}/nearby`, { params });
  }
}
