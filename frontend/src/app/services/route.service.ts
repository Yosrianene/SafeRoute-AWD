import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { catchError } from 'rxjs/operators';
import { of } from 'rxjs';
import {
  Itinerary,
  ItineraryRequest,
  Favorite,
  FavoriteRequest,
  RouteHistory,
  RouteHistoryRequest,
  SafeRoute
} from '../models/route.models';

/**
 * Service Angular gérant le protocole de communication REST
 * entre le Frontend et le Microservice MS3 (Route Service / API Gateway)
 */
@Injectable({
  providedIn: 'root'
})
export class RouteService {
  private baseUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  // ─── 1. Itinéraires (Itineraries) ──────────────────────────────────────────
  getAllItineraries(): Observable<Itinerary[]> {
    return this.http.get<Itinerary[]>(`${this.baseUrl}/itineraries`);
  }

  getItinerariesByUser(userId: number): Observable<Itinerary[]> {
    return this.http.get<Itinerary[]>(`${this.baseUrl}/itineraries/user/${userId}`);
  }

  getItineraryById(id: number): Observable<Itinerary> {
    return this.http.get<Itinerary>(`${this.baseUrl}/itineraries/${id}`);
  }

  createItinerary(request: ItineraryRequest): Observable<Itinerary> {
    return this.http.post<Itinerary>(`${this.baseUrl}/itineraries`, request);
  }

  deleteItinerary(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/itineraries/${id}`);
  }

  getEcoImpact(id: number, mode: string = 'DRIVING'): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/itineraries/${id}/eco-impact?mode=${encodeURIComponent(mode)}`);
  }

  exportItineraryGeoJson(id: number): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/itineraries/${id}/export`);
  }

  checkDeviation(id: number, lat: number, lng: number, thresholdMeters: number = 150): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/itineraries/${id}/check-deviation`, { lat, lng, thresholdMeters });
  }

  // ─── 2. Favoris (Favorites) ────────────────────────────────────────────────
  getFavoritesByUser(userId: number): Observable<Favorite[]> {
    return this.http.get<Favorite[]>(`${this.baseUrl}/favorites/user/${userId}`);
  }

  searchFavoritesByUser(userId: number, query: string): Observable<Favorite[]> {
    return this.http.get<Favorite[]>(`${this.baseUrl}/favorites/user/${userId}/search?q=${encodeURIComponent(query)}`);
  }

  renameFavorite(id: number, name: string): Observable<Favorite> {
    return this.http.put<Favorite>(`${this.baseUrl}/favorites/${id}`, { name });
  }

  addFavorite(request: FavoriteRequest): Observable<Favorite> {
    return this.http.post<Favorite>(`${this.baseUrl}/favorites`, request);
  }

  deleteFavorite(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/favorites/${id}`);
  }

  // ─── 3. Historique (History) ───────────────────────────────────────────────
  getHistoryByUser(userId: number): Observable<RouteHistory[]> {
    return this.http.get<RouteHistory[]>(`${this.baseUrl}/history/user/${userId}`);
  }

  getUserStats(userId: number): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/history/user/${userId}/stats`);
  }

  exportHistoryCsv(userId: number): Observable<string> {
    return this.http.get(`${this.baseUrl}/history/user/${userId}/export-csv`, { responseType: 'text' });
  }

  clearHistoryByUser(userId: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/history/user/${userId}/clear`);
  }

  recordHistory(request: RouteHistoryRequest): Observable<RouteHistory> {
    return this.http.post<RouteHistory>(`${this.baseUrl}/history`, request);
  }

  deleteHistory(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/history/${id}`);
  }

  // ─── 4. Itinéraire Sûr (Safe Route) ────────────────────────────────────────
  getSafeRouteByItinerary(itineraryId: number): Observable<SafeRoute> {
    return this.http.get<SafeRoute>(`${this.baseUrl}/safe/itinerary/${itineraryId}`);
  }

  analyseSafeRoute(itineraryId: number): Observable<SafeRoute> {
    return this.http.post<SafeRoute>(`${this.baseUrl}/safe/analyse/${itineraryId}`, {});
  }

  // ─── 5. Vérification de la disponibilité des services ─────────────────────
  // On appelle directement les actuators — CORS activé sur les deux services
  checkEurekaHealth(): Observable<any> {
    return this.http.get<any>('http://localhost:8761/actuator/health').pipe(
      catchError(() => of({ status: 'DOWN' }))
    );
  }

  checkBackendHealth(): Observable<any> {
    return this.http.get<any>('http://localhost:8082/actuator/health').pipe(
      catchError(() => of({ status: 'DOWN' }))
    );
  }
}
