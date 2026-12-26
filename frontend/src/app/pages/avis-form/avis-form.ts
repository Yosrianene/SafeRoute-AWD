import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AvisApi } from '../../avis/avis-api';
import { NIVEAUX, TYPES_CIBLE, TypeCible, avisErrorMessage } from '../../avis/avis.model';
import { AvisStore } from '../../avis/avis.store';
import { keycloak } from '../../keycloak';
import { PageTitre } from '../../shared/page-titre';
import { zoneTexte } from '../../zones/zone.model';
import { ZoneStore } from '../../zones/zone.store';

/**
 * Donner un avis (/app/donner-un-avis) ou modifier le sien (/app/avis/:id/modifier).
 * Les autres pages peuvent préremplir la cible : /app/donner-un-avis?type=INCIDENT&cible=12
 */
@Component({
  selector: 'app-avis-form',
  imports: [FormsModule, PageTitre, RouterLink],
  templateUrl: './avis-form.html',
  styleUrl: './avis-form.css',
})
export class AvisFormulaire {
  private readonly api = inject(AvisApi);
  private readonly store = inject(AvisStore);
  private readonly router = inject(Router);

  protected readonly zoneStore = inject(ZoneStore);
  protected readonly zoneTexte = zoneTexte;

  protected readonly types = TYPES_CIBLE;
  protected readonly niveaux = NIVEAUX;

  // null = nouvel avis ; sinon numéro de l'avis modifié
  protected readonly id: number | null;
  protected readonly typeCible = signal<TypeCible>('INCIDENT');
  protected readonly note = signal(0);
  protected readonly survol = signal(0);
  protected cibleId = '';
  protected commentaire = '';

  protected readonly saving = signal(false);
  protected readonly success = signal('');
  protected readonly error = signal('');

  constructor() {
    const route = inject(ActivatedRoute).snapshot;
    this.id = Number(route.paramMap.get('id')) || null;
    if (this.id) {
      this.charger(this.id);
      return;
    }
    this.zoneStore.load();
    const type = route.queryParamMap.get('type') as TypeCible | null;
    if (type && TYPES_CIBLE.some((t) => t.key === type)) this.typeCible.set(type);
    this.cibleId = route.queryParamMap.get('cible') ?? '';
  }

  protected choisirType(type: TypeCible): void {
    if (type === this.typeCible()) return;
    this.typeCible.set(type);
    this.cibleId = '';
  }

  protected aide(): string {
    return TYPES_CIBLE.find((t) => t.key === this.typeCible())?.aide ?? '';
  }

  protected envoyer(): void {
    if (!this.note()) {
      this.error.set('Choisissez une note de 1 à 5 étoiles.');
      return;
    }
    this.saving.set(true);
    this.success.set('');
    this.error.set('');
    const commentaire = this.commentaire.trim();
    const appel = this.id
      ? this.store.update(this.id, { note: this.note(), commentaire })
      : this.store.create({
          typeCible: this.typeCible(),
          cibleId: this.cibleId.trim(),
          note: this.note(),
          commentaire,
        });
    appel.subscribe({
      next: () => {
        this.saving.set(false);
        if (this.id) {
          this.router.navigate(['/app/avis']);
          return;
        }
        this.success.set('Merci ! Votre avis est enregistré.');
        this.cibleId = '';
        this.commentaire = '';
        this.note.set(0);
      },
      error: (err) => {
        this.error.set(avisErrorMessage(err));
        this.saving.set(false);
      },
    });
  }

  private charger(id: number): void {
    this.api.get(id).subscribe({
      next: (a) => {
        this.typeCible.set(a.typeCible);
        this.cibleId = a.cibleId;
        this.note.set(a.note);
        this.commentaire = a.commentaire ?? '';
        if (a.userId !== keycloak.subject) {
          this.error.set('Seul l’auteur de cet avis peut le modifier.');
        }
      },
      error: (err) => this.error.set(avisErrorMessage(err)),
    });
  }
}
