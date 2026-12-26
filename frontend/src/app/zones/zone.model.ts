import { distanceM } from '../routes/geometrie';
import { Point } from '../routes/route.model';

// Types et textes des zones à risque échangés avec MS5 (riskzone-service).

export type NiveauRisque = 'FAIBLE' | 'MOYEN' | 'ELEVE';

export interface Zone {
  id: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
  /** De 0 (sûr) à 100 (dangereux) */
  riskScore: number;
  incidentCount: number;
  level: NiveauRisque;
  lastUpdated: string;
}

/** Risque en un point précis ; zoneId est null hors de toute zone. */
export interface ScorePoint {
  lat: number;
  lng: number;
  riskScore: number;
  level: NiveauRisque;
  zoneId: string | null;
}

/** Un incident validé sur la carte de chaleur, weight de 0 à 1. */
export interface PointChaleur {
  lat: number;
  lng: number;
  weight: number;
}

export interface Recalcul {
  zones: number;
  incidentsUsed: number;
  ms2Synced: boolean;
  ms2IncidentsImported: number;
  computedAt: string;
}

export const NIVEAUX_RISQUE: Record<
  NiveauRisque,
  { label: string; couleur: string; badge: string }
> = {
  ELEVE: { label: 'Élevé', couleur: '#dc2626', badge: 'badge badge-danger' },
  MOYEN: { label: 'Moyen', couleur: '#f59e0b', badge: 'badge badge-warning' },
  FAIBLE: { label: 'Faible', couleur: '#12b76a', badge: 'badge badge-success' },
};

export function zoneTexte(z: Zone): string {
  const { label } = NIVEAUX_RISQUE[z.level];
  return `Risque ${label.toLowerCase()} (${z.riskScore}/100) · ${z.latitude.toFixed(4)}, ${z.longitude.toFixed(4)}`;
}

/** Zone la plus dangereuse contenant un point. */
export function zoneAuPoint(zones: Zone[], point: Point): Zone | undefined {
  return zones
    .filter((z) => distanceM(point, { lat: z.latitude, lng: z.longitude }) <= z.radiusMeters)
    .sort((a, b) => b.riskScore - a.riskScore)[0];
}
