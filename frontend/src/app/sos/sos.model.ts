import { HttpErrorResponse } from '@angular/common/http';
import { httpErrorMessage } from '../core/http-error';

export type SosStatus = 'ACTIVE' | 'EN_COURS' | 'RESOLUE' | 'ANNULEE';

export interface SosEmergencyContact {
  id?: number;
  userId?: number;
  nom?: string;
  telephone?: string;
  relation?: string;
}

export interface SosAlert {
  id: number;
  userId: number;
  keycloakId?: string | null;
  latitude: number;
  longitude: number;
  message: string;
  statut: SosStatus;
  date: string;
  notifiedContacts?: SosEmergencyContact[];
  contactsSource?: string;
}

export interface CreateSosRequest {
  latitude: number;
  longitude: number;
  message: string;
}

export interface UpdateLocationRequest {
  latitude: number;
  longitude: number;
}

export interface UrgencePreset {
  key: string;
  label: string;
  icone: string;
  message: string;
}

export const URGENCE_PRESETS: UrgencePreset[] = [
  {
    key: 'URGENT',
    label: 'Danger / Agression',
    icone: '🚨',
    message: 'Alerte agression ou danger immédiat — besoin d’assistance urgente',
  },
  {
    key: 'ACCIDENT',
    label: 'Accident route',
    icone: '🚗',
    message: 'Accident de la circulation — intervention urgente demandée',
  },
  {
    key: 'SAMU',
    label: 'Urgence médicale',
    icone: '🚑',
    message: 'Urgence médicale / malaise sur le trajet — besoin du SAMU',
  },
  {
    key: 'INCENDIE',
    label: 'Incendie / Feu',
    icone: '🔥',
    message: 'Départ d’incendie ou fumée dangereuse signalé à proximité',
  },
  {
    key: 'ZONE',
    label: 'Zone isolée',
    icone: '📍',
    message: 'Situation inquiétante dans une zone peu éclairée — suivi GPS actif',
  },
];

export function sosStatutLabel(statut: SosStatus): string {
  switch (statut) {
    case 'ACTIVE':
      return 'Active';
    case 'EN_COURS':
      return 'En cours';
    case 'RESOLUE':
      return 'Résolue';
    case 'ANNULEE':
      return 'Annulée';
  }
}

export function sosStatutBadge(statut: SosStatus): string {
  switch (statut) {
    case 'ACTIVE':
      return 'badge badge-danger';
    case 'EN_COURS':
      return 'badge badge-warning';
    case 'RESOLUE':
      return 'badge badge-success';
    case 'ANNULEE':
      return 'badge badge-neutral';
  }
}

export function isSosOpen(statut: SosStatus): boolean {
  return statut === 'ACTIVE' || statut === 'EN_COURS';
}

// MS4 renvoie du RFC 9457 Problem Details ({ title, status, detail, errors })
export function sosErrorMessage(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    const detail = err.error?.detail;
    if (typeof detail === 'string' && detail) {
      return `Erreur HTTP ${err.status} : ${detail}`;
    }
  }
  return httpErrorMessage(err);
}
