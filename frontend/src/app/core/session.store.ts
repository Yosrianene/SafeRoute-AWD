import { Injectable, inject, signal } from '@angular/core';
import { httpErrorMessage } from './http-error';
import { HomeResponse } from './models';
import { UserApi } from './user-api';

/** Profil résumé de l'utilisateur connecté (MS1), partagé par le menu et le tableau de bord. */
@Injectable({ providedIn: 'root' })
export class SessionStore {
  private readonly api = inject(UserApi);

  readonly home = signal<HomeResponse | null>(null);
  readonly error = signal('');

  load(): void {
    this.api.home().subscribe({
      next: (home) => {
        this.home.set(home);
        this.error.set('');
      },
      error: (err) => this.error.set(httpErrorMessage(err)),
    });
  }
}
