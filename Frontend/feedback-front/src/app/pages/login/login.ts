import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-login',
  imports: [FormsModule],
  template: `
  <div class="wrap">
    <div class="card box">
      <div class="logo">🛡️</div>
      <h1>SafeRoute · Avis citoyens</h1>
      <p class="sub">Connectez-vous pour consulter et donner vos avis</p>
      @if (erreur()) { <div class="alert alert-error">{{ erreur() }}</div> }
      <form (ngSubmit)="connecter()">
        <label for="u">Identifiant</label>
        <input id="u" class="input" name="u" [(ngModel)]="username" autocomplete="username" required />
        <label for="p">Mot de passe</label>
        <input id="p" class="input" name="p" type="password" [(ngModel)]="password" autocomplete="current-password" required />
        <button class="btn btn-green full" [disabled]="chargement()">{{ chargement() ? 'Connexion…' : 'Se connecter' }}</button>
      </form>
    </div>
  </div>`,
  styles: [`
    .wrap { min-height: 100vh; display: grid; place-items: center; background: radial-gradient(circle at 20% 20%, #e7f7ef, #f6f8fa 60%); }
    .box { width: 380px; padding: 32px; text-align: center; }
    .logo { width: 56px; height: 56px; margin: 0 auto 14px; border-radius: 16px; background: linear-gradient(135deg,#12b981,#0b7a53); display: grid; place-items: center; font-size: 26px; }
    form { text-align: left; margin-top: 20px; }
    .input { margin-bottom: 14px; }
    .full { width: 100%; justify-content: center; padding: 11px; }
    .hint { font-size: 12px; color: var(--muted); margin-top: 18px; }
  `],
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected username = '';
  protected password = '';
  protected readonly erreur = signal('');
  protected readonly chargement = signal(false);

  async connecter(): Promise<void> {
    this.erreur.set('');
    this.chargement.set(true);
    try {
      await this.auth.login(this.username, this.password);
      this.router.navigate(['/']);
    } catch (e) {
      this.erreur.set(e instanceof TypeError
        ? 'Service de connexion indisponible. Réessayez dans un instant.'
        : (e as Error).message);
    } finally {
      this.chargement.set(false);
    }
  }
}
