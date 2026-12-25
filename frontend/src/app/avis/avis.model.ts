import { HttpErrorResponse } from '@angular/common/http';
import { httpErrorMessage } from '../core/http-error';

// Types et textes des avis échangés avec MS6 (feedback-service).

export type TypeCible = 'INCIDENT' | 'ROUTE' | 'ZONE';

export interface Avis {
  id: number;
  userId: string;
  typeCible: TypeCible;
  cibleId: string;
  note: number;
  commentaire: string | null;
  date: string;
}

export interface AvisRequest {
  typeCible: TypeCible;
  cibleId: string;
  note: number;
  commentaire: string;
}

export interface AvisUpdate {
  note: number;
  commentaire: string;
}

/** Page renvoyée par MS6 : { content, page: { size, number, totalElements, totalPages } } */
export interface PageAvis {
  content: Avis[];
  page: { size: number; number: number; totalElements: number; totalPages: number };
}

/** repartition : note (1 à 5) -> nombre d'avis */
export interface AvisStats {
  typeCible: TypeCible | null;
  cibleId: string;
  moyenne: number;
  nombre: number;
  repartition: Record<string, number>;
}

export const TYPES_CIBLE: { key: TypeCible; label: string; icone: string; aide: string }[] = [
  { key: 'INCIDENT', label: 'Incident', icone: '⚠️', aide: 'Numéro du signalement' },
  { key: 'ROUTE', label: 'Itinéraire', icone: '🛣️', aide: 'Numéro de l’itinéraire' },
  { key: 'ZONE', label: 'Zone à risque', icone: '📍', aide: 'Identifiant de la zone' },
];

// Échelle de la note de sécurité, de 1 à 5
export const NIVEAUX = ['', 'Très dangereux', 'Dangereux', 'Moyen', 'Sûr', 'Très sûr'];

export function cibleLabel(type: TypeCible): string {
  const info = TYPES_CIBLE.find((t) => t.key === type);
  return info ? `${info.icone} ${info.label}` : type;
}

export function noteBadge(note: number): string {
  if (note >= 4) return 'badge badge-success';
  return note === 3 ? 'badge badge-warning' : 'badge badge-danger';
}

// MS6 répond au format Problem Details : { title, detail, errors }.
export function avisErrorMessage(err: unknown): string {
  if (err instanceof HttpErrorResponse && typeof err.error?.detail === 'string') {
    const champs = Object.entries(err.error.errors ?? {})
      .map(([champ, message]) => `${champ} : ${message}`)
      .join(' ; ');
    return `Erreur HTTP ${err.status} : ${err.error.detail}${champs ? ` (${champs})` : ''}`;
  }
  return httpErrorMessage(err);
}
