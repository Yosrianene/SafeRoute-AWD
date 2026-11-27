// ─── Interfaces correspondant aux entités & DTOs du MS3 Route Service ─────

export interface Itinerary {
  id?: number;
  userId: number;
  name: string;
  startLocation: string;
  endLocation: string;
  startLat: number;
  startLng: number;
  endLat: number;
  endLng: number;
  distance?: number;
  duration?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ItineraryRequest {
  userId: number;
  name: string;
  startLocation: string;
  endLocation: string;
  startLat: number;
  startLng: number;
  endLat: number;
  endLng: number;
  distance?: number;
  duration?: number;
}

export interface Favorite {
  id?: number;
  userId: number;
  itineraryId: number;
  name?: string;
  createdAt?: string;
}

export interface FavoriteRequest {
  userId: number;
  itineraryId: number;
  name?: string;
}

export interface RouteHistory {
  id?: number;
  userId: number;
  itineraryId: number;
  traveledAt?: string;
  durationMinutes?: number;
}

export interface RouteHistoryRequest {
  userId: number;
  itineraryId: number;
  traveledAt?: string;
  durationMinutes?: number;
}

export interface AlternativeRoute {
  name: string;
  extraDistanceKm: number;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
}

export interface SafeRoute {
  id?: number;
  itineraryId: number;
  safetyScore: number; // 0 - 100
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  alternativeRoutes?: AlternativeRoute[];
  analyzedAt?: string;
}
