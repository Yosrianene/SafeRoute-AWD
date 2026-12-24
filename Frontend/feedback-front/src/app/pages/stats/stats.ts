import { Component, OnInit, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { FeedbackService, Stats, TypeCible, messageErreur } from '../../core/feedback.service';
import { Stars } from '../../shared/stars';
import { TYPES, typeLabel } from '../../shared/labels';

/** GET /api/feedbacks/stats?cibleId=&typeCible= : moyenne, nombre et répartition des notes. */
@Component({
  selector: 'app-stats',
  imports: [FormsModule, DecimalPipe, Stars],
  templateUrl: './stats.html',
  styleUrl: './stats.css',
})
export class StatsPage implements OnInit {
  private readonly api = inject(FeedbackService);
  private readonly route = inject(ActivatedRoute);
  protected readonly types = TYPES;
  protected readonly typeLabel = typeLabel;
  protected cibleId = '';
  protected typeCible: TypeCible | '' = '';
  protected readonly stats = signal<Stats | null>(null);
  protected readonly erreur = signal('');

  ngOnInit(): void {
    this.route.queryParamMap.subscribe(q => {
      this.cibleId = q.get('cibleId') ?? '';
      this.typeCible = (q.get('typeCible') as TypeCible) ?? '';
      if (this.cibleId) this.chercher();
    });
  }

  protected chercher(): void {
    if (!this.cibleId.trim()) return;
    this.api.stats(this.cibleId.trim(), this.typeCible).subscribe({
      next: s => { this.stats.set(s); this.erreur.set(''); },
      error: e => { this.erreur.set(messageErreur(e)); this.stats.set(null); },
    });
  }

  protected pct(n: number): number {
    const s = this.stats();
    return s && s.nombre ? Math.round((n / s.nombre) * 100) : 0;
  }

  protected notes = [5, 4, 3, 2, 1];
  protected readonly Math = Math;
}
