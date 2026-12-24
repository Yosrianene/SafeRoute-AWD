import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Avis, AvisRequest, AvisStats, AvisUpdate, PageAvis, TypeCible } from './avis.model';

// Tous les appels à MS6 (feedback-service), via l'API Gateway.
@Injectable({ providedIn: 'root' })
export class AvisApi {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/feedbacks';

  list(): Observable<PageAvis> {
    const params = new HttpParams().set('size', 200).set('sort', 'date,desc');
    return this.http.get<PageAvis>(this.base, { params });
  }

  get(id: number): Observable<Avis> {
    return this.http.get<Avis>(`${this.base}/${id}`);
  }

  create(body: AvisRequest): Observable<Avis> {
    return this.http.post<Avis>(this.base, body);
  }

  update(id: number, body: AvisUpdate): Observable<Avis> {
    return this.http.put<Avis>(`${this.base}/${id}`, body);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }

  // Moyenne, nombre d'avis et répartition des notes d'une cible (typeCible facultatif)
  stats(cibleId: string, typeCible?: TypeCible): Observable<AvisStats> {
    let params = new HttpParams().set('cibleId', cibleId);
    if (typeCible) params = params.set('typeCible', typeCible);
    return this.http.get<AvisStats>(`${this.base}/stats`, { params });
  }
}
