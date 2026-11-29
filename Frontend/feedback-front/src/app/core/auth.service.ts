import { Injectable, computed, signal } from '@angular/core';
import { CONFIG } from './config';

interface Session {
  token: string;
  username: string;
  sub: string;
  roles: string[];
  expiresAt: number;
}

const STORAGE_KEY = 'saferoute.feedback.session';

/**
 * Connexion Keycloak (realm saferoute, client public saferoute-front) avec identifiant et mot de passe.
 * Le token JWT obtenu est ensuite ajouté à chaque appel de la Gateway par l'intercepteur.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly session = signal<Session | null>(this.restore());

  readonly isLoggedIn = computed(() => {
    const s = this.session();
    return !!s && s.expiresAt > Date.now();
  });
  readonly username = computed(() => this.session()?.username ?? '');
  readonly userId = computed(() => this.session()?.sub ?? '');
  readonly isAdmin = computed(() => this.session()?.roles.includes('ADMIN') ?? false);

  token(): string | null {
    return this.isLoggedIn() ? this.session()!.token : null;
  }

  async login(username: string, password: string): Promise<void> {
    const body = new URLSearchParams({
      grant_type: 'password',
      client_id: CONFIG.keycloakClientId,
      username,
      password,
    });
    const res = await fetch(CONFIG.keycloakTokenUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });
    if (!res.ok) {
      throw new Error(res.status === 401 ? 'Identifiant ou mot de passe incorrect.' : 'Connexion impossible pour le moment.');
    }
    const json = await res.json();
    const payload = JSON.parse(atob(json.access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    const s: Session = {
      token: json.access_token,
      username: payload.preferred_username ?? username,
      sub: payload.sub,
      roles: payload.realm_access?.roles ?? [],
      expiresAt: payload.exp * 1000,
    };
    this.session.set(s);
    try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch { /* stockage indisponible */ }
  }

  logout(): void {
    this.session.set(null);
    try { sessionStorage.removeItem(STORAGE_KEY); } catch { /* stockage indisponible */ }
  }

  private restore(): Session | null {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      const s = raw ? (JSON.parse(raw) as Session) : null;
      return s && s.expiresAt > Date.now() ? s : null;
    } catch {
      return null;
    }
  }
}
