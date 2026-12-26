import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { interval } from 'rxjs';
import { AvisStore } from '../../avis/avis.store';
import { APP_URL } from '../../config';
import { initials, roleLabel } from '../../core/labels';
import { SessionStore } from '../../core/session.store';
import { IncidentStore } from '../../incidents/incident.store';
import { isAdmin, keycloak, username } from '../../keycloak';
import { NotificationStore } from '../../notifications/notification.store';
import { LieuField } from '../../routes/lieu-field';
import { Lieu } from '../../routes/route.model';
import { TrajetStore } from '../../routes/trajet.store';
import { Voix } from '../../routes/voix';
import { Icon } from '../../shared/icon';
import { Logo } from '../../shared/logo';
import { SosStore } from '../../sos/sos.store';
import { ZoneStore } from '../../zones/zone.store';

interface MenuItem {
  label: string;
  icone: string;
  link: string;
  params?: Record<string, string>;
}

// Mise en page commune aux pages connectées : barre latérale + barre du haut + contenu.
@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon, LieuField, Logo],
  templateUrl: './shell.html',
  host: { '(document:keydown.control.k)': 'chercher($event)' },
})
export class Shell {
  private readonly router = inject(Router);
  private readonly session = inject(SessionStore);
  private readonly incidents = inject(IncidentStore);
  private readonly trajets = inject(TrajetStore);
  private readonly avis = inject(AvisStore);
  private readonly sos = inject(SosStore);
  private readonly zones = inject(ZoneStore);
  private readonly notifications = inject(NotificationStore);
  protected readonly voix = inject(Voix);

  protected readonly user = computed(() => {
    const home = this.session.home();
    return home?.firstName || username() || 'Utilisateur';
  });
  protected readonly avatar = computed(() => initials(this.user()));
  protected readonly role = roleLabel(isAdmin() ? 'ADMIN' : 'USER');

  // Menu ouvert/fermé (utile seulement sur petit écran)
  protected readonly menuOpen = signal(false);
  protected readonly recherche = signal('');

  protected readonly sections: { titre: string; items: MenuItem[] }[] = [
    {
      titre: '',
      items: [
        { label: 'Tableau de bord', icone: '🗺️', link: '/app/dashboard' },
        { label: 'Itinéraires', icone: '🛣️', link: '/app/itineraires' },
        { label: 'Favoris', icone: '⭐', link: '/app/favoris' },
        { label: 'Historique', icone: '🕒', link: '/app/historique' },
      ],
    },
    {
      titre: 'Autres services',
      items: [
        { label: 'Signalements', icone: '⚠️', link: '/app/incidents' },
        { label: 'Signaler un incident', icone: '📢', link: '/app/signaler' },
        { label: 'Zones à risque', icone: '📍', link: '/app/zones' },
        { label: 'Notifications', icone: '🔔', link: '/app/notifications' },
        { label: 'Avis citoyens', icone: '💬', link: '/app/avis' },
        { label: 'Donner un avis', icone: '✍️', link: '/app/donner-un-avis' },
        { label: 'Mon profil', icone: '👤', link: '/app/profile' },
        { label: 'Contacts d’urgence', icone: '📞', link: '/app/contacts' },
        { label: 'SOS & Urgences', icone: '🆘', link: '/app/sos' },
      ],
    },
    {
      titre: 'Administration',
      items: isAdmin()
        ? [
            { label: 'Utilisateurs', icone: '👥', link: '/app/users' },
            { label: 'Modération', icone: '🛡️', link: '/app/moderation' },
            { label: 'Itinéraires citoyens', icone: '🧭', link: '/app/itineraires-citoyens' },
            { label: 'Supervision SOS', icone: '🚨', link: '/app/admin-sos' },
          ]
        : [],
    },
  ];

  protected readonly compteurs = computed<Record<string, { nombre: number; couleur: string }>>(
    () => ({
      '/app/itineraires': { nombre: this.trajets.itineraires()?.length ?? 0, couleur: '' },
      '/app/favoris': { nombre: this.trajets.favoris()?.length ?? 0, couleur: 'ambre' },
      '/app/historique': { nombre: this.trajets.historique()?.length ?? 0, couleur: 'bleu' },
      '/app/zones': { nombre: this.zones.elevees().length, couleur: 'ambre' },
      '/app/notifications': { nombre: this.notifications.nonLues().length, couleur: 'ambre' },
      '/app/avis': { nombre: this.avis.avis().length, couleur: '' },
      '/app/sos': { nombre: this.sos.mesAlertesActives().length, couleur: 'ambre' },
      '/app/admin-sos': { nombre: this.sos.alertesActivesAdmin().length, couleur: 'ambre' },
    }),
  );

  // État réel de chaque microservice, d'après sa dernière réponse (null = pas encore répondu)
  protected readonly services = computed(() => [
    { nom: 'User Service', ok: etat(this.session.error(), !!this.session.home()) },
    { nom: 'Incident Service', ok: etat(this.incidents.error(), !this.incidents.loading()) },
    { nom: 'Route Service', ok: etat(this.trajets.error(), !!this.trajets.itineraires()) },
    { nom: 'Feedback Service', ok: etat(this.avis.error(), this.avis.charge()) },
    { nom: 'Risk Zone Service', ok: etat(this.zones.error(), this.zones.charge()) },
    {
      nom: 'Notification Service',
      ok: etat(this.notifications.error(), this.notifications.charge()),
    },
    { nom: 'SoS Service', ok: etat(this.sos.error(), this.sos.charge()) },
  ]);
  protected readonly etatGlobal = computed(() => {
    const services = this.services();
    if (services.some((s) => s.ok === false)) return 'Service indisponible ❌';
    return services.every((s) => s.ok) ? 'SafeRoute • En ligne ✅' : 'Connexion…';
  });

  constructor() {
    this.actualiser();
    // Nouvelles notifications toutes les 15 s
    interval(15_000)
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.notifications.load());
  }

  protected actualiser(): void {
    this.session.load();
    this.incidents.load();
    this.trajets.load();
    this.avis.load();
    this.sos.load();
    this.zones.load();
    this.notifications.load();
  }

  protected chercher(e: Event): void {
    e.preventDefault();
    document.getElementById('recherche-globale')?.focus();
  }

  /** Le tableau de bord prend le lieu choisi comme destination. */
  protected allerVers({ nom, lat, lng }: Lieu): void {
    this.recherche.set('');
    this.router.navigate(['/app/dashboard'], { queryParams: { lieu: nom, lat, lng } });
  }

  protected closeMenu(): void {
    this.menuOpen.set(false);
  }

  protected logout(): void {
    keycloak.logout({ redirectUri: APP_URL });
  }
}

function etat(erreur: string, charge: boolean): boolean | null {
  return erreur ? false : charge || null;
}
