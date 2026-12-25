import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { keycloak } from '../keycloak';
import { AvisApi } from './avis-api';
import { Avis, AvisRequest, AvisUpdate, avisErrorMessage } from './avis.model';

/** État partagé par les pages d'avis : une seule source de données. */
@Injectable({ providedIn: 'root' })
export class AvisStore {
  private readonly api = inject(AvisApi);

  readonly avis = signal<Avis[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');
  // true dès la première réponse de MS6 (état du service dans le menu)
  readonly charge = signal(false);

  // userId d'un avis = claim "sub" du token Keycloak de son auteur
  readonly mesAvis = computed(() => this.avis().filter((a) => a.userId === keycloak.subject));
  readonly moyenne = computed(() => {
    const liste = this.avis();
    return liste.length ? liste.reduce((somme, a) => somme + a.note, 0) / liste.length : 0;
  });

  load(): void {
    this.loading.set(true);
    this.api.list().subscribe({
      next: (page) => {
        this.avis.set(page.content);
        this.error.set('');
        this.charge.set(true);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(avisErrorMessage(err));
        this.loading.set(false);
      },
    });
  }

  create(body: AvisRequest): Observable<Avis> {
    return this.api.create(body).pipe(tap(() => this.load()));
  }

  update(id: number, body: AvisUpdate): Observable<Avis> {
    return this.api.update(id, body).pipe(tap(() => this.load()));
  }

  delete(id: number): Observable<void> {
    return this.api.delete(id).pipe(tap(() => this.load()));
  }
}
