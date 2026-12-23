import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { httpErrorMessage } from '../../core/http-error';
import { modeLabel, roleLabel } from '../../core/labels';
import { HomeResponse } from '../../core/models';
import { UserApi } from '../../core/user-api';
import { isAdmin, username } from '../../keycloak';
import { Icon } from '../../shared/icon';
import { IncidentOverview } from './incident-overview';
import { TrajetOverview } from './trajet-overview';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, Icon, IncidentOverview, TrajetOverview],
  templateUrl: './dashboard.html',
})
export class Dashboard {
  private readonly api = inject(UserApi);

  protected readonly home = signal<HomeResponse | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal('');

  protected readonly admin = isAdmin();
  protected readonly user = username();
  protected readonly modeLabel = modeLabel;
  protected readonly roleLabel = roleLabel;

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.home().subscribe({
      next: (home) => {
        this.home.set(home);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(httpErrorMessage(err));
        this.loading.set(false);
      },
    });
  }
}
