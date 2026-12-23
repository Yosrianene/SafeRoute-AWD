import { Component, ElementRef, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { PubIcon } from '../shared/pub-icon';
import { PublicPage } from '../shared/public-page';

type FieldName = 'name' | 'email' | 'subject' | 'message';

// Page Contact publique. Démonstration : aucune API de contact n'existe, rien n'est envoyé.
@Component({
  selector: 'app-contact-page',
  imports: [ReactiveFormsModule, PublicPage, PubIcon],
  templateUrl: './contact.html',
  styleUrl: './contact.css',
})
export class ContactPage {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected readonly maxMessage = 1000;
  protected readonly status = signal<'idle' | 'success' | 'error'>('idle');

  protected readonly form = new FormGroup({
    name: text([notBlank, Validators.minLength(2), Validators.maxLength(80)]),
    email: text([notBlank, Validators.pattern(/^\s*[^\s@]+@[^\s@]+\.[^\s@]{2,}\s*$/)]),
    subject: text([notBlank, Validators.minLength(3), Validators.maxLength(120)]),
    message: text([notBlank, Validators.minLength(10), Validators.maxLength(this.maxMessage)]),
  });

  constructor() {
    scrollTo(0, 0);
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.status.set('error');
      const first = (Object.keys(this.form.controls) as FieldName[]).find(
        (name) => this.form.controls[name].invalid,
      );
      this.host.querySelector<HTMLElement>(`#contact-${first}`)?.focus();
      return;
    }
    this.form.reset();
    this.status.set('success');
  }

  // Message d'erreur d'un champ, ou '' s'il est correct ou pas encore touché
  protected error(name: FieldName): string {
    const control = this.form.controls[name];
    if (!control.touched || !control.errors) {
      return '';
    }
    if (control.errors['blank']) {
      return 'Ce champ est obligatoire.';
    }
    if (control.errors['pattern']) {
      return 'Saisissez une adresse e-mail complète, par exemple nom@exemple.com.';
    }
    const { minlength, maxlength } = control.errors;
    return minlength
      ? `Au moins ${minlength.requiredLength} caractères.`
      : `Au plus ${maxlength.requiredLength} caractères.`;
  }
}

function text(validators: ((control: AbstractControl) => ValidationErrors | null)[]) {
  return new FormControl('', { nonNullable: true, validators });
}

// Refuse aussi un champ qui ne contient que des espaces
function notBlank(control: AbstractControl<string>): ValidationErrors | null {
  return control.value.trim() ? null : { blank: true };
}
