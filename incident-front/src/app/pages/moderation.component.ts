import { Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Observable } from 'rxjs';
import { Incident, infoType, libelleStatut, niveauGravite } from '../incidents/incident.model';
import { IncidentStore } from '../incidents/incident.store';

@Component({
  selector: 'app-moderation',
  imports: [DatePipe],
  template: `
    <div class="page-head">
      <div>
        <h2 class="page-title">Modération des signalements</h2>
        <p class="subtitle">Valide ou rejette les incidents signalés par les citoyens. Seuls les incidents validés alimentent les zones à risque.</p>
      </div>
      <span class="count-pill">{{ store.enAttente().length }} en attente</span>
    </div>

    @if (info()) { <div class="alert ok">{{ info() }}</div> }
    @if (erreur()) { <div class="alert error">{{ erreur() }}</div> }
    @if (store.erreur()) { <div class="alert error">{{ store.erreur() }}</div> }

    <div class="card table-card">
      <table>
        <thead>
          <tr><th>ID</th><th>Type</th><th>Description</th><th>Gravité</th><th>Position</th><th>Signalé par</th><th>Date</th><th>Actions</th></tr>
        </thead>
        <tbody>
          @for (i of store.enAttente(); track i.id) {
            <tr>
              <td class="id">#{{ i.id }}</td>
              <td><strong>{{ infoType(i.type).icone }} {{ infoType(i.type).label }}</strong></td>
              <td>{{ i.description }}</td>
              <td><span [class]="'level ' + niveau(i.gravite).classe">{{ niveau(i.gravite).libelle }}</span></td>
              <td><span class="pill">{{ i.latitude }}, {{ i.longitude }}</span></td>
              <td>{{ i.userId }}</td>
              <td>{{ i.date | date: 'dd/MM HH:mm' }}</td>
              <td class="actions">
                <button class="btn btn-green sm" type="button" (click)="valider(i)">Valider</button>
                <button class="btn btn-warn sm" type="button" (click)="rejeter(i)">Rejeter</button>
                <button class="btn btn-icon" type="button" title="Supprimer" (click)="supprimer(i)">🗑</button>
              </td>
            </tr>
          } @empty {
            <tr><td colspan="8" class="empty">Rien à modérer pour le moment.</td></tr>
          }
        </tbody>
      </table>
    </div>

    <h3 class="section-title">Déjà modérés</h3>
    <div class="card table-card">
      <table>
        <thead><tr><th>ID</th><th>Type</th><th>Description</th><th>Statut</th><th>Date</th><th>Actions</th></tr></thead>
        <tbody>
          @for (i of store.moderes(); track i.id) {
            <tr>
              <td class="id">#{{ i.id }}</td>
              <td><strong>{{ infoType(i.type).icone }} {{ infoType(i.type).label }}</strong></td>
              <td>{{ i.description }}</td>
              <td><span [class]="'badge ' + i.status">{{ statut(i.status) }}</span></td>
              <td>{{ i.date | date: 'dd/MM HH:mm' }}</td>
              <td class="actions"><button class="btn btn-icon" type="button" title="Supprimer" (click)="supprimer(i)">🗑</button></td>
            </tr>
          } @empty {
            <tr><td colspan="6" class="empty">Aucun incident modéré pour le moment.</td></tr>
          }
        </tbody>
      </table>
    </div>
  `
})
export class ModerationComponent {
  store = inject(IncidentStore);
  infoType = infoType;
  niveau = niveauGravite;
  statut = libelleStatut;

  info = signal('');
  erreur = signal('');

  private lancer(action: Observable<unknown>, message: string) {
    this.info.set('');
    this.erreur.set('');
    action.subscribe({
      next: () => this.info.set(message),
      error: () => this.erreur.set('Action impossible. Vérifie que le service est démarré.')
    });
  }

  valider(i: Incident) {
    this.lancer(this.store.valider(i.id!), `Incident #${i.id} validé.`);
  }

  rejeter(i: Incident) {
    this.lancer(this.store.rejeter(i.id!), `Incident #${i.id} rejeté.`);
  }

  supprimer(i: Incident) {
    if (!confirm(`Supprimer définitivement l'incident #${i.id} ?`)) return;
    this.lancer(this.store.supprimer(i.id!), `Incident #${i.id} supprimé.`);
  }
}
