export type SosStatus = 'ACTIVE' | 'EN_COURS' | 'RESOLUE' | 'ANNULEE';

export interface SosAlert {
  id: number;
  userId: number;
  latitude: number;
  longitude: number;
  message: string;
  statut: SosStatus;
  date: string;
}

export interface EmergencyContact {
  id: number;
  userId: number;
  nom: string;
  telephone: string;
  relation: string;
}

export interface CreateSosRequest {
  userId?: number;
  latitude: number;
  longitude: number;
  message?: string;
}

export interface UpdateLocationRequest {
  latitude: number;
  longitude: number;
}

export interface PatchSosRequest {
  latitude?: number;
  longitude?: number;
  message?: string;
  statut?: SosStatus;
}

export interface CreateEmergencyContactRequest {
  userId?: number;
  nom: string;
  telephone: string;
  relation?: string;
}

export interface ProblemDetail {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  timestamp?: string;
  errors?: Record<string, string>;
}

export interface ServicesHealth {
  eureka: 'UP' | 'DOWN' | 'UNKNOWN';
  sosService: 'UP' | 'DOWN' | 'UNKNOWN';
  apiGateway: 'UP' | 'DOWN' | 'UNKNOWN';
  springBootVersion: string;
}

export type BackendTarget = 'gateway' | 'direct';

export interface AuthConfig {
  mode: 'demo' | 'keycloak';
  userId: number;
  username: string;
  role: 'Citoyen' | 'Administrateur';
  token: string | null;
  backendTarget: BackendTarget;
}

export type ActiveView = 'dashboard' | 'alerts' | 'contacts' | 'history';

export type PortalMode = 'user' | 'admin';

export type AdminTab = 'users' | 'alerts';

export interface AdminUserOverview {
  userId: number;
  totalAlerts: number;
  activeAlerts: number;
  resolvedAlerts: number;
  cancelledAlerts: number;
  contactsCount: number;
  lastAlertDate: string | null;
  alerts: SosAlert[];
}
