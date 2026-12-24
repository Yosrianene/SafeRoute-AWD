import { Component, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { httpErrorMessage } from '../../core/http-error';
import { MODE_OPTIONS, initials, modeLabel, roleLabel, statusLabel } from '../../core/labels';
import { PreferredMode, UserResponse } from '../../core/models';
import { SessionStore } from '../../core/session.store';
import { UserApi } from '../../core/user-api';
import { username } from '../../keycloak';
import { PageTitre } from '../../shared/page-titre';

@Component({
  selector: 'app-profile',
  imports: [PageTitre, ReactiveFormsModule],
  templateUrl: './profile.html',
})
export class Profile {
  private readonly api = inject(UserApi);
  private readonly session = inject(SessionStore);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly profile = signal<UserResponse | null>(null);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly success = signal('');

  protected readonly modes = MODE_OPTIONS;
  protected readonly modeLabel = modeLabel;
  protected readonly roleLabel = roleLabel;
  protected readonly statusLabel = statusLabel;

  // Nom complet, ou identifiant Keycloak si le profil est encore vide
  protected readonly fullName = computed(() => {
    const p = this.profile();
    return [p?.firstName, p?.lastName].filter(Boolean).join(' ') || username();
  });
  protected readonly avatar = computed(() => initials(this.fullName()));

  protected readonly form = this.fb.group({
    firstName: '',
    lastName: '',
    email: ['', Validators.email],
    city: '',
    preferredMode: this.fb.control<PreferredMode | ''>(''),
    avoidNight: false,
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.me().subscribe({
      next: (profile) => {
        this.show(profile);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(httpErrorMessage(err));
        this.loading.set(false);
      },
    });
  }

  protected save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.saving()) {
      return;
    }
    this.saving.set(true);
    this.error.set('');
    this.success.set('');

    // Un champ vide est envoyé à null : "" serait refusé pour l'énumération,
    // et compterait comme un vrai email (unique) en base.
    const v = this.form.getRawValue();
    this.api
      .updateMe({
        firstName: v.firstName.trim() || null,
        lastName: v.lastName.trim() || null,
        email: v.email.trim() || null,
        city: v.city.trim() || null,
        avoidNight: v.avoidNight,
        preferredMode: v.preferredMode || null,
      })
      .subscribe({
        next: (profile) => {
          this.show(profile);
          this.success.set('Profil enregistré.');
          this.session.load();
          this.saving.set(false);
        },
        error: (err) => {
          this.error.set(httpErrorMessage(err));
          this.saving.set(false);
        },
      });
  }

  // Remet le formulaire aux valeurs enregistrées
  protected cancel(): void {
    const profile = this.profile();
    if (profile) {
      this.error.set('');
      this.success.set('');
      this.show(profile);
    }
  }

  private show(profile: UserResponse): void {
    this.profile.set(profile);
    this.form.reset({
      firstName: profile.firstName ?? '',
      lastName: profile.lastName ?? '',
      email: profile.email ?? '',
      city: profile.city ?? '',
      preferredMode: profile.preferredMode ?? '',
      avoidNight: profile.avoidNight,
    });
  }
}
