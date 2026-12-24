import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { Feedback, FeedbackService, TypeCible, messageErreur } from '../../core/feedback.service';
import { Stars } from '../../shared/stars';
import { TYPES, typeIcon, typeLabel } from '../../shared/labels';

@Component({
  selector: 'app-feedback-list',
  imports: [RouterLink, DatePipe, FormsModule, Stars],
  templateUrl: './feedback-list.html',
  styleUrl: './feedback-list.css',
})
export class FeedbackList implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly api = inject(FeedbackService);
  protected readonly types = TYPES;
  protected readonly typeLabel = typeLabel;
  protected readonly typeIcon = typeIcon;

  protected readonly avis = signal<Feedback[]>([]);
  protected readonly erreur = signal('');
  protected readonly message = signal('');
  protected readonly chargement = signal(true);
  protected filtreType = signal<TypeCible | ''>('');
  protected texte = signal('');

  protected readonly visibles = computed(() => {
    const q = this.texte().toLowerCase().trim();
    return this.avis().filter(f =>
      !q || f.cibleId.toLowerCase().includes(q) || (f.commentaire ?? '').toLowerCase().includes(q));
  });

  ngOnInit(): void { this.charger(); }

  protected charger(): void {
    this.chargement.set(true);
    this.api.list(this.filtreType()).subscribe({
      next: p => { this.avis.set(p.content); this.erreur.set(''); this.chargement.set(false); },
      error: e => { this.erreur.set(messageErreur(e)); this.chargement.set(false); },
    });
  }

  protected estAMoi(f: Feedback): boolean { return f.userId === this.auth.userId(); }

  protected supprimer(f: Feedback): void {
    if (!confirm(`Supprimer l'avis n° ${f.id} ?`)) return;
    this.api.delete(f.id).subscribe({
      next: () => { this.message.set(`Avis n° ${f.id} supprimé.`); this.charger(); },
      error: e => this.erreur.set(messageErreur(e)),
    });
  }
}
