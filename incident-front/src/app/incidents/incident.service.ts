import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Incident } from './incident.model';

@Injectable({ providedIn: 'root' })
export class IncidentService {
  private http = inject(HttpClient);
  // Via le proxy Angular -> API Gateway -> incident-service (découverte Eureka)
  private baseUrl = '/incident-service/incidents';

  getAll(): Observable<Incident[]> {
    return this.http.get<Incident[]>(this.baseUrl);
  }

  getById(id: number): Observable<Incident> {
    return this.http.get<Incident>(`${this.baseUrl}/${id}`);
  }

  create(incident: Incident): Observable<Incident> {
    return this.http.post<Incident>(this.baseUrl, incident);
  }

  validate(id: number): Observable<Incident> {
    return this.http.put<Incident>(`${this.baseUrl}/${id}/validate`, {});
  }

  // Nécessite l'endpoint PUT /incidents/{id}/reject côté Spring (voir le guide)
  reject(id: number): Observable<Incident> {
    return this.http.put<Incident>(`${this.baseUrl}/${id}/reject`, {});
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  nearby(lat: number, lng: number, radius: number): Observable<Incident[]> {
    const params = new HttpParams().set('lat', lat).set('lng', lng).set('radius', radius);
    return this.http.get<Incident[]>(`${this.baseUrl}/nearby`, { params });
  }
}
