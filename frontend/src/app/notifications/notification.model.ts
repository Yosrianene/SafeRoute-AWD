// Types et textes des notifications échangées avec MS7 (notification-service).

export type StatutNotification = 'UNREAD' | 'READ' | 'ARCHIVED';
export type Priorite = 'LOW' | 'NORMAL' | 'HIGH' | 'CRITICAL';

export interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  status: StatutNotification;
  priority: Priorite;
  date: string;
}

/** Abonnement à une zone ; "zone" contient l'identifiant de la zone de MS5. */
export interface Abonnement {
  id: string;
  zone: string;
  createdAt: string;
}

const TYPES: Record<string, { label: string; icone: string }> = {
  SOS_ALERT: { label: 'Alerte SOS', icone: '🆘' },
  INCIDENT_NEARBY: { label: 'Incident proche', icone: '🚨' },
  RISK_ZONE: { label: 'Zone à risque', icone: '📍' },
  STATUS_UPDATE: { label: 'Mise à jour', icone: '📡' },
  ROUTE_DEVIATION: { label: 'Déviation', icone: '⚠️' },
  ALERT_CREATED: { label: 'Alerte créée', icone: '🔔' },
  ROUTE_COMPLETED: { label: 'Trajet terminé', icone: '✅' },
  SYSTEM: { label: 'Système', icone: 'ℹ️' },
};

export function typeNotification(type: string): { label: string; icone: string } {
  return TYPES[type] ?? { label: type, icone: '🔔' };
}

export const PRIORITES: Record<Priorite, { label: string; badge: string }> = {
  LOW: { label: 'Faible', badge: 'badge badge-neutral' },
  NORMAL: { label: 'Normale', badge: 'badge badge-bleu' },
  HIGH: { label: 'Haute', badge: 'badge badge-warning' },
  CRITICAL: { label: 'Critique', badge: 'badge badge-danger' },
};
