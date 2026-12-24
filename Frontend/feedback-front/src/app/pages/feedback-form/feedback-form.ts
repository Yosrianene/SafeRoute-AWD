import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FeedbackService, TypeCible, messageErreur } from '../../core/feedback.service';
import { TYPES } from '../../shared/labels';

/** Création (POST) ou modification (PUT) d'un avis. */
@Component({
  selector: 'app-feedback-form',
  imports: [FormsModule, RouterLink],
  templateUrl: './feedback-form.html',
  styleUrl: './feedback-form.css',
})
export class FeedbackForm implements OnInit {
  private readonly api = inject(FeedbackService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly types = TYPES;
  protected readonly libelles = ['', 'Très dangereux', 'Dangereux', 'Moyen', 'Sûr', 'Très sûr'];

  protected readonly id = signal<number | null>(null);
  protected readonly typeCible = signal<TypeCible>('INCIDENT');
  protected readonly note = signal(0);
  protected readonly survol = signal(0);
  protected cibleId = '';
  protected commentaire = '';
  protected readonly erreur = signal('');
  protected readonly envoi = signal(false);

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (id) {
      this.id.set(id);
      this.api.get(id).subscribe({
        next: f => { this.typeCible.set(f.typeCible); this.cibleId = f.cibleId; this.note.set(f.note); this.commentaire = f.commentaire ?? ''; },
        error: e => this.erreur.set(messageErreur(e)),
      });
    }
  }

  protected envoyer(): void {
    if (!this.note()) { this.erreur.set('Choisissez une note de 1 à 5 étoiles.'); return; }
    if (!this.id() && !this.cibleId.trim()) { this.erreur.set('Indiquez l’identifiant de la cible.'); return; }
    this.erreur.set('');
    this.envoi.set(true);
    const id = this.id();
    const appel = id
      ? this.api.update(id, { note: this.note(), commentaire: this.commentaire })
      : this.api.create({ typeCible: this.typeCible(), cibleId: this.cibleId.trim(), note: this.note(), commentaire: this.commentaire });
    appel.subscribe({
      next: () => this.router.navigate(['/avis']),
      error: e => { this.erreur.set(messageErreur(e)); this.envoi.set(false); },
    });
  }
}
