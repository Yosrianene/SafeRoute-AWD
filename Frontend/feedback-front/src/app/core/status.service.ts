import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { CONFIG } from './config';

/** État des briques (Actuator) affiché en bas du menu : Gateway, Eureka, Feedback Service. */
@Injectable({ providedIn: 'root' })
export class StatusService {
  private readonly http = inject(HttpClient);
  readonly gateway = signal<boolean | null>(null);
  readonly eureka = signal<boolean | null>(null);
  readonly feedback = signal<boolean | null>(null);

  refresh(): void {
    // La Gateway publie la santé de son lien avec Eureka (composant discoveryComposite)
    this.http.get<any>(`${CONFIG.gatewayUrl}/actuator/health`).subscribe({
      next: h => { this.gateway.set(h.status === 'UP'); this.eureka.set(h.components?.discoveryComposite?.status === 'UP'); },
      error: e => {
        const h = e.error;
        this.gateway.set(e.status !== 0);
        this.eureka.set(h?.components?.discoveryComposite?.status === 'UP');
      },
    });
    // Santé du MS6 via la Gateway (route par découverte Eureka)
    this.http.get<any>(`${CONFIG.gatewayUrl}/feedback-service/actuator/health`).subscribe({
      next: h => this.feedback.set(h.status === 'UP'),
      error: () => this.feedback.set(false),
    });
  }
}
