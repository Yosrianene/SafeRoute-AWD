import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  ContactRequest,
  ContactResponse,
  HomeResponse,
  ProfileUpdate,
  Role,
  UserResponse,
  UserStatus,
} from './models';

// Tous les appels à MS1. Le token JWT est ajouté par auth-interceptor.ts.
// Attention : dans les URL /api/users/{id}/..., {id} est le keycloakId (texte), pas l'id numérique.
@Injectable({ providedIn: 'root' })
export class UserApi {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/users';

  // ----- Utilisateur connecté -----

  home(): Observable<HomeResponse> {
    return this.http.get<HomeResponse>(`${this.base}/me/home`);
  }

  me(): Observable<UserResponse> {
    return this.http.get<UserResponse>(`${this.base}/me`);
  }

  updateMe(body: ProfileUpdate): Observable<UserResponse> {
    return this.http.put<UserResponse>(`${this.base}/me`, body);
  }

  // ----- Contacts d'urgence -----

  contacts(keycloakId: string): Observable<ContactResponse[]> {
    return this.http.get<ContactResponse[]>(`${this.userUrl(keycloakId)}/contacts`);
  }

  addContact(body: ContactRequest): Observable<ContactResponse> {
    return this.http.post<ContactResponse>(`${this.base}/me/contacts`, body);
  }

  deleteContact(contactId: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/me/contacts/${contactId}`);
  }

  // ----- Administration -----

  list(status: UserStatus | ''): Observable<UserResponse[]> {
    const params: Record<string, string> = status ? { status } : {};
    return this.http.get<UserResponse[]>(this.base, { params });
  }

  block(keycloakId: string): Observable<UserResponse> {
    return this.http.put<UserResponse>(`${this.userUrl(keycloakId)}/block`, null);
  }

  unblock(keycloakId: string): Observable<UserResponse> {
    return this.http.put<UserResponse>(`${this.userUrl(keycloakId)}/unblock`, null);
  }

  changeRole(keycloakId: string, role: Role): Observable<UserResponse> {
    return this.http.put<UserResponse>(`${this.userUrl(keycloakId)}/role`, { role });
  }

  private userUrl(keycloakId: string): string {
    return `${this.base}/${encodeURIComponent(keycloakId)}`;
  }
}
