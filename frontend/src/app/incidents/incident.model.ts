// Types et textes des incidents échangés avec MS2 (incident-service).

export type IncidentType = 'ACCIDENT' | 'ZONE_DANGEREUSE' | 'ECLAIRAGE_DEFAILLANT' | 'AGRESSION';
export type IncidentStatus = 'EN_ATTENTE' | 'VALIDE' | 'REJETE';

export interface Incident {
  id: number;
  type: IncidentType;
  description: string | null;
  latitude: number;
  longitude: number;
  gravite: number | null;
  status: IncidentStatus;
  date: string;
  userId: string | null;
}

export interface IncidentRequest {
  type: IncidentType;
  description: string;
  latitude: number;
  longitude: number;
  gravite: number;
  userId: string | null;
}

export const TYPES_INCIDENT: { key: IncidentType; label: string; icone: string }[] = [
  { key: 'ACCIDENT', label: 'Accident', icone: '🚗' },
  { key: 'ZONE_DANGEREUSE', label: 'Zone dangereuse', icone: '⚠️' },
  { key: 'ECLAIRAGE_DEFAILLANT', label: 'Éclairage défaillant', icone: '💡' },
  { key: 'AGRESSION', label: 'Agression', icone: '🛡️' },
];

export const STATUTS: Record<IncidentStatus, { label: string; couleur: string; badge: string }> = {
  EN_ATTENTE: { label: 'En attente', couleur: '#f59e0b', badge: 'badge badge-warning' },
  VALIDE: { label: 'Validé', couleur: '#12b76a', badge: 'badge badge-success' },
  REJETE: { label: 'Rejeté', couleur: '#dc2626', badge: 'badge badge-danger' },
};

export function typeLabel(type: IncidentType): string {
  const info = TYPES_INCIDENT.find((t) => t.key === type);
  return info ? `${info.icone} ${info.label}` : type;
}

export function graviteLabel(gravite: number | null): string {
  if (gravite === null) return 'Non renseignée';
  if (gravite <= 2) return 'Faible';
  if (gravite === 3) return 'Moyenne';
  return gravite === 4 ? 'Élevée' : 'Très élevée';
}

export function graviteBadge(gravite: number | null): string {
  if (gravite === null || gravite <= 2) return 'badge badge-neutral';
  return gravite === 3 ? 'badge badge-warning' : 'badge badge-danger';
}
