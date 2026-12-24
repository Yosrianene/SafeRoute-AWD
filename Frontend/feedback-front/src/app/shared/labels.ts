import { TypeCible } from '../core/feedback.service';

export const TYPES: { value: TypeCible; label: string; icon: string; service: string }[] = [
  { value: 'INCIDENT', label: 'Incident', icon: '⚠️', service: 'Accident ou danger signalé' },
  { value: 'ROUTE', label: 'Itinéraire', icon: '🗺️', service: 'Trajet enregistré' },
  { value: 'ZONE', label: 'Zone à risque', icon: '📍', service: 'Secteur de la carte' },
];

export function typeLabel(t: TypeCible): string {
  return TYPES.find(x => x.value === t)?.label ?? t;
}
export function typeIcon(t: TypeCible): string {
  return TYPES.find(x => x.value === t)?.icon ?? '•';
}
