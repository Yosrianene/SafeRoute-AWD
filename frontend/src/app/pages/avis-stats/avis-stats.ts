import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AvisApi } from '../../avis/avis-api';
import {
  AvisStats,
  NIVEAUX,
  TYPES_CIBLE,
  TypeCible,
  avisErrorMessage,
  cibleLabel,
} from '../../avis/avis.model';
import { AvisStore } from '../../avis/avis.store';
import { Etoiles } from '../../avis/etoiles';
import { PageTitre } from '../../shared/page-titre';
import { zoneTexte } from '../../zones/zone.model';
import { ZoneStore } from '../../zones/zone.store';

interface CibleNotee {
  typeCible: TypeCible;
  cibleId: string;
  nombre: number;
  moyenne: number;
}

/** Moyenne et répartition des notes d'une cible (/app/avis/statistiques?type=ROUTE&cible=3). */
@Component({
  selector: 'app-avis-stats',
  imports: [DecimalPipe, Etoiles, FormsModule, PageTitre, RouterLink],
  templateUrl: './avis-stats.html',
  styleUrl: './avis-stats.css',
})
export class AvisStatistiques {
  private readonly api = inject(AvisApi);
  protected readonly store = inject(AvisStore);
  protected readonly zoneStore = inject(ZoneStore);
  protected readonly zoneTexte = zoneTexte;

  protected readonly types = TYPES_CIBLE;
  protected readonly niveaux = NIVEAUX;
  protected readonly cibleLabel = cibleLabel;

  protected typeCible: TypeCible | '' = '';
  protected cibleId = '';
  protected readonly stats = signal<AvisStats | null>(null);
  protected readonly error = signal('');

  // Les cibles qui ont reçu le plus d'avis, calculées à partir de la liste déjà chargée
  protected readonly plusNotees = computed<CibleNotee[]>(() => {
    const groupes = new Map<string, CibleNotee>();
    for (const a of this.store.avis()) {
      const cle = `${a.typeCible}|${a.cibleId}`;
      const g = groupes.get(cle) ?? {
        typeCible: a.typeCible,
        cibleId: a.cibleId,
        nombre: 0,
        moyenne: 0,
      };
      g.moyenne = (g.moyenne * g.nombre + a.note) / (g.nombre + 1);
      g.nombre++;
      groupes.set(cle, g);
    }
    return [...groupes.values()].sort((x, y) => y.nombre - x.nombre).slice(0, 5);
  });

  constructor() {
    this.store.load();
    this.zoneStore.load();
    const params = inject(ActivatedRoute).snapshot.queryParamMap;
    const type = params.get('type') as TypeCible | null;
    this.typeCible = type && TYPES_CIBLE.some((t) => t.key === type) ? type : '';
    this.cibleId = params.get('cible') ?? '';
    if (this.cibleId) this.afficher();
  }

  protected choisir(c: CibleNotee): void {
    this.typeCible = c.typeCible;
    this.cibleId = c.cibleId;
    this.afficher();
  }

  protected afficher(): void {
    const cible = this.cibleId.trim();
    if (!cible) return;
    this.error.set('');
    this.api.stats(cible, this.typeCible || undefined).subscribe({
      next: (s) => this.stats.set(s),
      error: (err) => {
        this.stats.set(null);
        this.error.set(avisErrorMessage(err));
      },
    });
  }

  protected arrondi(moyenne: number): number {
    return Math.round(moyenne);
  }

  // Part de chaque note (5 en premier) pour les barres de répartition
  protected repartition(s: AvisStats): { note: number; nombre: number; part: number }[] {
    return [5, 4, 3, 2, 1].map((note) => {
      const nombre = s.repartition[note] ?? 0;
      return { note, nombre, part: s.nombre ? (nombre * 100) / s.nombre : 0 };
    });
  }
}
