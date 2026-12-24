import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { switchMap } from 'rxjs';
import { httpErrorMessage } from '../../core/http-error';
import { initials } from '../../core/labels';
import { ContactResponse } from '../../core/models';
import { SessionStore } from '../../core/session.store';
import { UserApi } from '../../core/user-api';
import { keycloak } from '../../keycloak';
import { Icon } from '../../shared/icon';
import { PageTitre } from '../../shared/page-titre';

// Au moins un caractère visible : refuse un champ rempli seulement d'espaces
const NOT_BLANK = /\S/;

@Component({
  selector: 'app-contacts',
  imports: [Icon, PageTitre, ReactiveFormsModule],
  templateUrl: './contacts.html',
})
export class Contacts {
  private readonly api = inject(UserApi);
  private readonly session = inject(SessionStore);
  private readonly fb = inject(NonNullableFormBuilder);

  // null = liste pas encore chargée (différent d'une liste vide)
  protected readonly contacts = signal<ContactResponse[] | null>(null);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly deletingId = signal<number | null>(null);
  protected readonly error = signal('');
  protected readonly initials = initials;

  protected readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.pattern(NOT_BLANK)]],
    phone: ['', [Validators.required, Validators.pattern(NOT_BLANK)]],
    relation: '',
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set('');
    // GET /me d'abord : il crée le profil à la 1re connexion, sinon /{id}/contacts répond 404
    this.api
      .me()
      .pipe(switchMap((me) => this.api.contacts(keycloak.subject ?? me.keycloakId)))
      .subscribe({
        next: (contacts) => {
          this.contacts.set(contacts);
          this.loading.set(false);
        },
        error: (err) => {
          this.error.set(httpErrorMessage(err));
          this.loading.set(false);
        },
      });
  }

  protected add(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.saving()) {
      return;
    }
    this.saving.set(true);
    this.error.set('');
    const v = this.form.getRawValue();
    this.api
      .addContact({
        name: v.name.trim(),
        phone: v.phone.trim(),
        relation: v.relation.trim() || null,
      })
      .subscribe({
        next: (contact) => {
          this.contacts.update((list) => [...(list ?? []), contact]);
          this.session.load(); // compteur du tableau de bord
          this.form.reset();
          this.saving.set(false);
        },
        error: (err) => {
          this.error.set(httpErrorMessage(err));
          this.saving.set(false);
        },
      });
  }

  protected remove(contact: ContactResponse): void {
    if (!confirm(`Supprimer ${contact.name} de vos contacts d’urgence ?`)) {
      return;
    }
    this.deletingId.set(contact.id);
    this.error.set('');
    this.api.deleteContact(contact.id).subscribe({
      next: () => {
        this.contacts.update((list) => (list ?? []).filter((c) => c.id !== contact.id));
        this.deletingId.set(null);
        this.session.load();
      },
      error: (err) => {
        this.error.set(httpErrorMessage(err));
        this.deletingId.set(null);
      },
    });
  }
}
