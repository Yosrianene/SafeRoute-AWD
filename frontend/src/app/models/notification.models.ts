export type NotificationStatus = 'UNREAD' | 'READ' | 'ARCHIVED';
export type NotificationType   =
  'SOS_ALERT' | 'INCIDENT_NEARBY' | 'RISK_ZONE' | 'STATUS_UPDATE' |
  'ROUTE_DEVIATION' | 'ALERT_CREATED' | 'ROUTE_COMPLETED' | 'SYSTEM';

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  lu?: boolean;
  status: NotificationStatus;
  priority: 'LOW' | 'NORMAL' | 'HIGH' | 'CRITICAL';
  referenceId?: number;
  referenceType?: string;
  eventId?: string;
  metadata?: string;
  sentViaEmail: boolean;
  emailSentAt?: string;
  date?: string;
  createdAt: string;
  readAt?: string;
}

export interface NotificationRequest {
  type: NotificationType;
  title: string;
  message: string;
  priority?: string;
  referenceId?: number;
  referenceType?: string;
  metadata?: string;
}

export interface NotificationStats {
  userId: string;
  totalNotifications: number;
  unreadCount: number;
  readCount: number;
  archivedCount: number;
  routeDeviationCount: number;
  incidentNearbyCount: number;
  alertCreatedCount: number;
  routeCompletedCount: number;
  systemCount: number;
}

// Kept for backward compat with preferences panel
export interface NotificationPreference {
  userId: number;
  emailEnabled: boolean;
  pushEnabled: boolean;
  inAppEnabled: boolean;
  routeDeviationEnabled: boolean;
  incidentNearbyEnabled: boolean;
  alertCreatedEnabled: boolean;
  routeCompletedEnabled: boolean;
  systemEnabled: boolean;
  quietHoursEnabled: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
}
