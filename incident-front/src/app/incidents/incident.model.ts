export type IncidentType = 'ACCIDENT' | 'ZONE_DANGEREUSE' | 'ECLAIRAGE_DEFAILLANT' | 'AGRESSION';
export type IncidentStatus = 'EN_ATTENTE' | 'VALIDE' | 'REJETE';

export interface Incident {
  id?: number;
  type: IncidentType;
  description: string;
  latitude: number;
  longitude: number;
  gravite: number;
  status?: IncidentStatus;
  date?: string;
  userId?: string;
}

export const TYPES_INCIDENT: { key: IncidentType; label: string; couleur: string; icone: string }[] = [
  { key: 'ACCIDENT', label: 'Accident', couleur: '#ef4444', icone: '🚗' },
  { key: 'ZONE_DANGEREUSE', label: 'Zone dangereuse', couleur: '#f59e0b', icone: '⚠️' },
  { key: 'ECLAIRAGE_DEFAILLANT', label: 'Éclairage défaillant', couleur: '#3b82f6', icone: '💡' },
  { key: 'AGRESSION', label: 'Agression', couleur: '#8b5cf6', icone: '🛡️' }
];

export const LIBELLES_STATUT: Record<IncidentStatus, string> = {
  EN_ATTENTE: 'En attente',
  VALIDE: 'Validé',
  REJETE: 'Rejeté'
};

export const COULEURS_STATUT: Record<IncidentStatus, string> = {
  EN_ATTENTE: '#f59e0b',
  VALIDE: '#10b981',
  REJETE: '#ef4444'
};

export function infoType(type: IncidentType) {
  return TYPES_INCIDENT.find(t => t.key === type) ?? TYPES_INCIDENT[0];
}

export function libelleStatut(statut?: IncidentStatus): string {
  return statut ? LIBELLES_STATUT[statut] : '';
}

export function niveauGravite(gravite?: number): { libelle: string; classe: string } {
  if (!gravite || gravite <= 2) return { libelle: 'Faible', classe: 'low' };
  if (gravite === 3) return { libelle: 'Moyen', classe: 'mid' };
  if (gravite === 4) return { libelle: 'Élevé', classe: 'high' };
  return { libelle: 'Très élevé', classe: 'high' };
}
