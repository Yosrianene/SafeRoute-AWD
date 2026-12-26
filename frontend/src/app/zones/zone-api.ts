import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { PointChaleur, Recalcul, ScorePoint, Zone } from './zone.model';

// Tous les appels à MS5 (riskzone-service), via l'API Gateway.
@Injectable({ providedIn: 'root' })
export class ZoneApi {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/risk-zones';

  list(): Observable<Zone[]> {
    return this.http.get<Zone[]>(this.base);
  }

  score(lat: number, lng: number): Observable<ScorePoint> {
    const params = new HttpParams().set('lat', lat.toFixed(6)).set('lng', lng.toFixed(6));
    return this.http.get<ScorePoint>(`${this.base}/score`, { params });
  }

  chaleur(): Observable<PointChaleur[]> {
    return this.http.get<PointChaleur[]>(`${this.base}/heatmap`);
  }

  /** Réservé à ADMIN. */
  recalculer(): Observable<Recalcul> {
    return this.http.post<Recalcul>(`${this.base}/recompute`, null);
  }
}
