import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { httpErrorMessage } from '../../core/http-error';
import {
  Incident,
  STATUTS,
  graviteBadge,
  graviteLabel,
  typeLabel,
} from '../../incidents/incident.model';
import { IncidentStore } from '../../incidents/incident.store';
import { isAdmin } from '../../keycloak';
import { Icon } from '../../shared/icon';
import { PageTitre } from '../../shared/page-titre';

@Component({
  selector: 'app-moderation',
  imports: [DatePipe, Icon, PageTitre],
  templateUrl: './moderation.html',
})
export class Moderation {
  protected readonly store = inject(IncidentStore);
  protected readonly admin = isAdmin();

  protected readonly statuts = STATUTS;
  protected readonly typeLabel = typeLabel;
  protected readonly graviteLabel = graviteLabel;
  protected readonly graviteBadge = graviteBadge;

  protected readonly busy = signal(false);
  protected readonly error = signal('');

  constructor() {
    if (this.admin) {
      this.store.load();
    }
  }

  protected valider(i: Incident): void {
    this.run(this.store.validate(i.id));
  }

  protected rejeter(i: Incident): void {
    this.run(this.store.reject(i.id));
  }

  protected supprimer(i: Incident): void {
    if (confirm(`Supprimer définitivement l’incident n° ${i.id} ?`)) {
      this.run(this.store.delete(i.id));
    }
  }

  private run(action: Observable<unknown>): void {
    this.busy.set(true);
    this.error.set('');
    action.subscribe({
      next: () => this.busy.set(false),
      error: (err) => {
        this.error.set(httpErrorMessage(err));
        this.busy.set(false);
      },
    });
  }
}
