import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { keycloak } from '../keycloak';
import { Favorite, Itinerary, ItineraryRequest, RouteHistory, RouteStats } from './route.model';

// Tous les appels à MS3 (route-service), via l'API Gateway.
// MS3 lit l'utilisateur dans le token et refuse (403) les données des autres.
@Injectable({ providedIn: 'root' })
export class RouteApi {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/routes';

  // ----- Itinéraires -----

  /** Si le même départ et la même arrivée existent déjà, MS3 met à jour cet itinéraire. */
  save(body: ItineraryRequest): Observable<Itinerary> {
    return this.http.post<Itinerary>(`${this.base}/itineraries`, body);
  }

  /** Itinéraires de tous les utilisateurs (ADMIN). */
  allItineraries(): Observable<Itinerary[]> {
    return this.http.get<Itinerary[]>(`${this.base}/itineraries`);
  }

  itineraries(): Observable<Itinerary[]> {
    return this.http.get<Itinerary[]>(`${this.base}/itineraries/${this.moi()}`);
  }

  deleteItinerary(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/itineraries/${id}`);
  }

  // ----- Favoris -----

  favorites(): Observable<Favorite[]> {
    return this.http.get<Favorite[]>(`${this.base}/favorites/${this.moi()}`);
  }

  addFavorite(itineraryId: number): Observable<Favorite> {
    return this.http.post<Favorite>(`${this.base}/favorites`, { itineraryId });
  }

  renameFavorite(id: number, name: string): Observable<Favorite> {
    return this.http.put<Favorite>(`${this.base}/favorites/${id}`, { name });
  }

  deleteFavorite(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/favorites/${id}`);
  }

  // ----- Historique -----

  history(): Observable<RouteHistory[]> {
    return this.http.get<RouteHistory[]>(`${this.base}/history`);
  }

  stats(): Observable<RouteStats> {
    return this.http.get<RouteStats>(`${this.base}/history/${this.moi()}/stats`);
  }

  recordTrip(itineraryId: number): Observable<RouteHistory> {
    return this.http.post<RouteHistory>(`${this.base}/history`, { itineraryId });
  }

  deleteHistory(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/history/${id}`);
  }

  clearHistory(): Observable<void> {
    return this.http.delete<void>(`${this.base}/history/${this.moi()}/clear`);
  }

  exportCsv(): Observable<string> {
    return this.http.get(`${this.base}/history/${this.moi()}/export-csv`, { responseType: 'text' });
  }

  private moi(): string {
    return `user/${encodeURIComponent(keycloak.subject ?? '')}`;
  }
}
