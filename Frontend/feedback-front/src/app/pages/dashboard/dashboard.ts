import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { Feedback, FeedbackService, messageErreur } from '../../core/feedback.service';
import { Stars } from '../../shared/stars';
import { TYPES, typeIcon, typeLabel } from '../../shared/labels';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, DatePipe, DecimalPipe, Stars],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly api = inject(FeedbackService);
  protected readonly avis = signal<Feedback[]>([]);
  protected readonly erreur = signal('');
  protected readonly typeLabel = typeLabel;
  protected readonly typeIcon = typeIcon;

  protected readonly moyenne = computed(() => {
    const a = this.avis();
    return a.length ? a.reduce((s, f) => s + f.note, 0) / a.length : 0;
  });
  protected readonly mesAvis = computed(() => this.avis().filter(f => f.userId === this.auth.userId()).length);
  protected readonly cinqEtoiles = computed(() => this.avis().filter(f => f.note === 5).length);
  protected readonly recents = computed(() => this.avis().slice(0, 5));

  /** Répartition des avis par type de cible, pour l'anneau. */
  protected readonly parType = computed(() => {
    const a = this.avis();
    const couleurs = ['#f59e0b', '#1a73c8', '#0f9d6b'];
    let debut = 0;
    return TYPES.map((t, i) => {
      const n = a.filter(f => f.typeCible === t.value).length;
      const part = a.length ? n / a.length : 0;
      const seg = { ...t, n, pct: Math.round(part * 100), couleur: couleurs[i], debut, part };
      debut += part;
      return seg;
    });
  });

  ngOnInit(): void {
    this.api.list().subscribe({
      next: p => this.avis.set(p.content),
      error: e => this.erreur.set(messageErreur(e)),
    });
  }

  /** Arc SVG de l'anneau (cercle de rayon 15.9155 → circonférence 100). */
  protected dash(part: number): string { return `${part * 100} ${100 - part * 100}`; }
  protected offset(debut: number): number { return 25 - debut * 100; }
}
