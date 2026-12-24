import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { FeedbackService } from '../core/feedback.service';
import { StatusService } from '../core/status.service';

@Component({
  selector: 'app-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './layout.html',
  styleUrl: './layout.css',
})
export class Layout implements OnInit, OnDestroy {
  protected readonly auth = inject(AuthService);
  protected readonly status = inject(StatusService);
  private readonly feedbacks = inject(FeedbackService);
  private readonly router = inject(Router);
  protected readonly total = signal<number | null>(null);
  protected recherche = '';

  private minuterie?: ReturnType<typeof setInterval>;

  ngOnInit(): void {
    this.status.refresh();
    // Mise à jour automatique de l'état des services toutes les 15 s
    this.minuterie = setInterval(() => this.status.refresh(), 15000);
    this.feedbacks.list().subscribe({ next: p => this.total.set(p.page?.totalElements ?? p.content.length), error: () => this.total.set(null) });
  }

  ngOnDestroy(): void {
    clearInterval(this.minuterie);
  }

  protected chercher(): void {
    const q = this.recherche.trim();
    if (q) this.router.navigate(['/statistiques'], { queryParams: { cibleId: q } });
  }

  protected logout(): void {
    this.auth.logout();
  }

  protected dot(v: boolean | null): string { return v === null ? 'dot wait' : v ? 'dot up' : 'dot down'; }
  protected tag(v: boolean | null): string { return v === null ? 'wait' : v ? 'up' : 'down'; }
  protected txt(v: boolean | null): string { return v === null ? '…' : v ? 'En ligne' : 'Hors ligne'; }

  protected initiales(): string {
    return this.auth.username().slice(0, 2).toUpperCase();
  }
}
