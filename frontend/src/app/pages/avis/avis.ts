import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AvisStore } from '../../avis/avis.store';
import {
  Avis,
  NIVEAUX,
  TYPES_CIBLE,
  TypeCible,
  avisErrorMessage,
  cibleLabel,
  noteBadge,
} from '../../avis/avis.model';
import { Etoiles } from '../../avis/etoiles';
import { isAdmin, keycloak } from '../../keycloak';
import { PageTitre } from '../../shared/page-titre';

type Filtre = 'TOUS' | 'MES' | TypeCible;

@Component({
  selector: 'app-avis',
  imports: [DatePipe, DecimalPipe, Etoiles, FormsModule, PageTitre, RouterLink],
  templateUrl: './avis.html',
  styleUrl: './avis.css',
})
export class AvisListe {
  protected readonly store = inject(AvisStore);

  protected readonly admin = isAdmin();
  protected readonly niveaux = NIVEAUX;
  protected readonly cibleLabel = cibleLabel;
  protected readonly noteBadge = noteBadge;

  protected readonly filtres: { key: Filtre; label: string }[] = [
    { key: 'TOUS', label: 'Tous' },
    ...TYPES_CIBLE.map((t) => ({ key: t.key as Filtre, label: `${t.icone} ${t.label}` })),
    { key: 'MES', label: '🙋 Mes avis' },
  ];

  protected readonly filtre = signal<Filtre>('TOUS');
  protected readonly recherche = signal('');
  protected readonly error = signal('');
  protected readonly success = signal('');

  protected readonly affiches = computed(() => {
    const texte = this.recherche().trim().toLowerCase();
    const filtre = this.filtre();
    return this.store
      .avis()
      .filter(
        (a) =>
          this.correspond(a, filtre) &&
          `${a.cibleId} ${a.commentaire ?? ''}`.toLowerCase().includes(texte),
      );
  });

  constructor() {
    this.store.load();
  }

  protected compte(filtre: Filtre): number {
    return this.store.avis().filter((a) => this.correspond(a, filtre)).length;
  }

  protected estAuteur(a: Avis): boolean {
    return a.userId === keycloak.subject;
  }

  protected supprimer(a: Avis): void {
    if (!confirm(`Supprimer l’avis sur ${cibleLabel(a.typeCible)} n° ${a.cibleId} ?`)) return;
    this.error.set('');
    this.success.set('');
    this.store.delete(a.id).subscribe({
      next: () => this.success.set('Avis supprimé.'),
      error: (err) => this.error.set(avisErrorMessage(err)),
    });
  }

  private correspond(a: Avis, filtre: Filtre): boolean {
    if (filtre === 'TOUS') return true;
    return filtre === 'MES' ? this.estAuteur(a) : a.typeCible === filtre;
  }
}
