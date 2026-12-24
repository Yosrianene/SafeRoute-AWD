import { Component, inject, signal } from '@angular/core';
import { Observable, Subscription } from 'rxjs';
import { httpErrorMessage } from '../../core/http-error';
import { roleLabel, statusLabel } from '../../core/labels';
import { UserResponse, UserStatus } from '../../core/models';
import { UserApi } from '../../core/user-api';
import { isAdmin, keycloak } from '../../keycloak';
import { Icon } from '../../shared/icon';
import { PageTitre } from '../../shared/page-titre';

@Component({
  selector: 'app-admin-users',
  imports: [Icon, PageTitre],
  templateUrl: './admin-users.html',
})
export class AdminUsers {
  private readonly api = inject(UserApi);
  private listRequest?: Subscription;

  protected readonly admin = isAdmin();
  protected readonly myId = keycloak.subject;

  // null = liste pas encore chargée (différent d'une liste vide)
  protected readonly users = signal<UserResponse[] | null>(null);
  protected readonly filter = signal<UserStatus | ''>('');
  protected readonly loading = signal(false);
  protected readonly busyId = signal<string | null>(null);
  protected readonly error = signal('');

  protected readonly roleLabel = roleLabel;
  protected readonly statusLabel = statusLabel;

  constructor() {
    if (this.admin) {
      this.load();
    }
  }

  protected load(): void {
    // Annule la requête précédente si on change de filtre avant sa réponse
    this.listRequest?.unsubscribe();
    this.loading.set(true);
    this.error.set('');
    this.users.set(null);
    this.listRequest = this.api.list(this.filter()).subscribe({
      next: (users) => {
        this.users.set(users);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(httpErrorMessage(err));
        this.loading.set(false);
      },
    });
  }

  protected changeFilter(value: string): void {
    this.filter.set(value as UserStatus | '');
    this.load();
  }

  protected block(user: UserResponse): void {
    this.run(user, this.api.block(user.keycloakId));
  }

  protected unblock(user: UserResponse): void {
    this.run(user, this.api.unblock(user.keycloakId));
  }

  protected toggleRole(user: UserResponse): void {
    this.run(user, this.api.changeRole(user.keycloakId, user.role === 'ADMIN' ? 'USER' : 'ADMIN'));
  }

  // Lance une action puis remplace la ligne par l'utilisateur renvoyé par MS1
  private run(user: UserResponse, action: Observable<UserResponse>): void {
    this.busyId.set(user.keycloakId);
    this.error.set('');
    action.subscribe({
      next: (updated) => {
        this.users.update((list) => this.replace(list, updated));
        this.busyId.set(null);
      },
      error: (err) => {
        this.error.set(httpErrorMessage(err));
        this.busyId.set(null);
      },
    });
  }

  // Une ligne qui ne correspond plus au filtre choisi disparaît du tableau
  private replace(list: UserResponse[] | null, updated: UserResponse): UserResponse[] | null {
    if (!list) {
      return list;
    }
    const filter = this.filter();
    return list
      .map((u) => (u.keycloakId === updated.keycloakId ? updated : u))
      .filter((u) => !filter || u.status === filter);
  }
}
