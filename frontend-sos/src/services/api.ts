import type {
  AdminUserOverview,
  AuthConfig,
  CreateEmergencyContactRequest,
  CreateSosRequest,
  EmergencyContact,
  PatchSosRequest,
  ProblemDetail,
  ServicesHealth,
  SosAlert,
  UpdateLocationRequest,
} from '../types/sos';

export class ApiError extends Error {
  status: number;
  problem?: ProblemDetail;

  constructor(message: string, status: number, problem?: ProblemDetail) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.problem = problem;
  }
}

function getBasePrefix(config: AuthConfig): string {
  return config.backendTarget === 'direct' ? '/api/direct' : '/api/gateway';
}

function buildHeaders(config: AuthConfig, hasBody = false): HeadersInit {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-User-Id': String(config.userId),
  };
  if (hasBody) {
    headers['Content-Type'] = 'application/json';
  }
  if (config.token) {
    headers['Authorization'] = `Bearer ${config.token}`;
  }
  return headers;
}

async function requestJson<T>(
  path: string,
  config: AuthConfig,
  options: RequestInit = {}
): Promise<T> {
  const base = getBasePrefix(config);
  const url = `${base}${path}`;
  const reqInit: RequestInit = {
    ...options,
    headers: {
      ...buildHeaders(config, Boolean(options.body)),
      ...(options.headers || {}),
    },
  };

  let response: Response;
  try {
    response = await fetch(url, reqInit);
  } catch (err) {
    if (config.backendTarget === 'gateway') {
      response = await fetch(`/api/direct${path}`, reqInit);
    } else {
      throw err;
    }
  }

  // If API Gateway hasn't synced Eureka registry yet (502/503/504), fallback transparently to MS4 :8084
  if (
    config.backendTarget === 'gateway' &&
    (response.status === 502 || response.status === 503 || response.status === 504)
  ) {
    try {
      const directRes = await fetch(`/api/direct${path}`, reqInit);
      if (directRes.ok || directRes.status < 500) {
        response = directRes;
      }
    } catch {
      // keep original gateway response
    }
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json') || contentType.includes('application/problem+json');
  const payload = isJson ? await response.json().catch(() => null) : await response.text().catch(() => '');

  if (!response.ok) {
    if (payload && typeof payload === 'object') {
      const problem = payload as ProblemDetail;
      const validationSummary = problem.errors
        ? Object.entries(problem.errors)
            .map(([k, v]) => `${k}: ${v}`)
            .join(' • ')
        : '';
      const msg =
        [problem.title, problem.detail, validationSummary].filter(Boolean).join(' — ') ||
        `Erreur HTTP ${response.status}`;
      throw new ApiError(msg, response.status, problem);
    }
    throw new ApiError(`Erreur serveur (HTTP ${response.status})`, response.status);
  }

  return payload as T;
}

// ==================== MS4 SOS ENDPOINTS ====================

export async function getMyAlerts(config: AuthConfig): Promise<SosAlert[]> {
  return requestJson<SosAlert[]>(`/sos/me?userId=${encodeURIComponent(config.userId)}`, config);
}

export async function getActiveAlerts(config: AuthConfig): Promise<SosAlert[]> {
  return requestJson<SosAlert[]>('/sos/active', config);
}

export async function getAdminAllAlerts(config: AuthConfig): Promise<SosAlert[]> {
  return requestJson<SosAlert[]>('/sos/admin/all', config);
}

export async function getAdminUsersOverview(config: AuthConfig): Promise<AdminUserOverview[]> {
  return requestJson<AdminUserOverview[]>('/sos/admin/users-overview', config);
}

export function buildAdminOverviewFromData(
  alerts: SosAlert[],
  contacts: EmergencyContact[]
): AdminUserOverview[] {
  const userIds = new Set<number>();
  alerts.forEach((a) => userIds.add(a.userId));
  contacts.forEach((c) => userIds.add(c.userId));

  return Array.from(userIds)
    .sort((a, b) => a - b)
    .map((userId) => {
      const userAlerts = alerts
        .filter((a) => a.userId === userId)
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      const userContacts = contacts.filter((c) => c.userId === userId);
      const activeCount = userAlerts.filter(
        (a) => a.statut === 'ACTIVE' || a.statut === 'EN_COURS'
      ).length;
      const resolvedCount = userAlerts.filter((a) => a.statut === 'RESOLUE').length;
      const cancelledCount = userAlerts.filter((a) => a.statut === 'ANNULEE').length;

      return {
        userId,
        totalAlerts: userAlerts.length,
        activeAlerts: activeCount,
        resolvedAlerts: resolvedCount,
        cancelledAlerts: cancelledCount,
        contactsCount: userContacts.length,
        lastAlertDate: userAlerts[0]?.date ?? null,
        alerts: userAlerts,
      };
    });
}

export async function getAlertById(id: number, config: AuthConfig): Promise<SosAlert> {
  return requestJson<SosAlert>(`/sos/${id}`, config);
}

export async function triggerSosAlert(
  payload: CreateSosRequest,
  config: AuthConfig,
  useEmergencyAlias = false
): Promise<SosAlert> {
  const endpoint = useEmergencyAlias ? '/emergency/sos' : '/sos';
  return requestJson<SosAlert>(endpoint, config, {
    method: 'POST',
    body: JSON.stringify({
      ...payload,
      userId: payload.userId ?? config.userId,
    }),
  });
}

export async function updateAlertLocation(
  id: number,
  payload: UpdateLocationRequest,
  config: AuthConfig
): Promise<SosAlert> {
  return requestJson<SosAlert>(`/sos/${id}/location`, config, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function patchSosAlert(
  id: number,
  payload: PatchSosRequest,
  config: AuthConfig
): Promise<SosAlert> {
  return requestJson<SosAlert>(`/sos/${id}`, config, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function cancelSosAlert(id: number, config: AuthConfig): Promise<SosAlert> {
  return requestJson<SosAlert>(`/sos/${id}/cancel`, config, {
    method: 'PUT',
  });
}

export async function resolveSosAlert(id: number, config: AuthConfig): Promise<SosAlert> {
  return requestJson<SosAlert>(`/sos/${id}/resolve`, config, {
    method: 'PUT',
  });
}

// ==================== EMERGENCY CONTACTS ENDPOINTS ====================

export async function getEmergencyContacts(config: AuthConfig): Promise<EmergencyContact[]> {
  return requestJson<EmergencyContact[]>(
    `/emergency/contacts?userId=${encodeURIComponent(config.userId)}`,
    config
  );
}

export async function addEmergencyContact(
  payload: CreateEmergencyContactRequest,
  config: AuthConfig
): Promise<EmergencyContact> {
  return requestJson<EmergencyContact>('/emergency/contacts', config, {
    method: 'POST',
    body: JSON.stringify({
      ...payload,
      userId: payload.userId ?? config.userId,
    }),
  });
}

export async function deleteEmergencyContact(id: number, config: AuthConfig): Promise<void> {
  return requestJson<void>(`/emergency/contacts/${id}`, config, {
    method: 'DELETE',
  });
}

// ==================== ACTUATOR HEALTHCHECKS ====================

async function probeHealth(url: string): Promise<'UP' | 'DOWN'> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);
    if (!res.ok) return 'DOWN';
    const data = await res.json().catch(() => null);
    return data?.status === 'UP' ? 'UP' : 'DOWN';
  } catch {
    return 'DOWN';
  }
}

export async function checkServicesHealth(config: AuthConfig): Promise<ServicesHealth> {
  const [eureka, gateway, directSos, gatewaySos] = await Promise.all([
    probeHealth('/api/eureka/actuator/health'),
    probeHealth('/api/gateway/actuator/health'),
    probeHealth('/api/direct/actuator/health'),
    probeHealth('/api/gateway/sos-service/actuator/health'),
  ]);

  const sosService: 'UP' | 'DOWN' =
    config.backendTarget === 'direct'
      ? directSos
      : gatewaySos === 'UP' || directSos === 'UP'
      ? 'UP'
      : 'DOWN';

  return {
    eureka,
    apiGateway: gateway,
    sosService,
    springBootVersion: '4.0.10',
  };
}

// ==================== KEYCLOAK OIDC LOGIN (S8) ====================

export interface KeycloakTokenResponse {
  access_token: string;
  expires_in: number;
  refresh_token?: string;
  token_type: string;
}

export async function loginWithKeycloak(
  username: string,
  password: string
): Promise<{ token: string; roles: string[]; preferredUsername: string }> {
  const body = new URLSearchParams({
    grant_type: 'password',
    client_id: 'saferoute-client',
    username,
    password,
  });

  const res = await fetch('/api/keycloak/realms/saferoute/protocol/openid-connect/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new ApiError(
      errText.includes('invalid_grant')
        ? 'Identifiants Keycloak invalides (essayez user/user123 ou admin/admin123)'
        : `Impossible de contacter Keycloak (HTTP ${res.status})`,
      res.status
    );
  }

  const data = (await res.json()) as KeycloakTokenResponse;
  const parts = data.access_token.split('.');
  let roles: string[] = [];
  let preferredUsername = username;

  if (parts.length === 3) {
    try {
      const decoded = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
      roles = decoded?.realm_access?.roles || [];
      preferredUsername = decoded?.preferred_username || username;
    } catch {
      // ignore JWT decode error
    }
  }

  return { token: data.access_token, roles, preferredUsername };
}

// ==================== FALLBACK DEMO DATA (matches DataInitializer.java) ====================

export const DEMO_ALERTS: SosAlert[] = [
  {
    id: 1,
    userId: 1,
    latitude: 36.8065,
    longitude: 10.1815,
    message: 'Alerte agression suspectée près de la station de métro',
    statut: 'ACTIVE',
    date: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
  },
  {
    id: 2,
    userId: 2,
    latitude: 36.812,
    longitude: 10.17,
    message: "Accident de la route mineur, besoin d'assistance",
    statut: 'EN_COURS',
    date: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
  },
  {
    id: 3,
    userId: 1,
    latitude: 36.799,
    longitude: 10.165,
    message: 'Problème résolu, les secours sont intervenus',
    statut: 'RESOLUE',
    date: new Date(Date.now() - 120 * 60 * 1000).toISOString(),
  },
];

export const DEMO_CONTACTS: EmergencyContact[] = [
  {
    id: 1,
    userId: 1,
    nom: 'Ahmed Trabelsi',
    telephone: '+216 98 123 456',
    relation: 'Père',
  },
  {
    id: 2,
    userId: 1,
    nom: 'Sarra Ben Ali',
    telephone: '+216 22 987 654',
    relation: 'Soeur',
  },
];
