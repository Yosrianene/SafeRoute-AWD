import { Injectable, signal } from '@angular/core';

/** Lecture à voix haute par le navigateur (aucun service externe). */
@Injectable({ providedIn: 'root' })
export class Voix {
  readonly active = signal(true);
  private readonly synthese = globalThis.speechSynthesis as SpeechSynthesis | undefined;

  constructor() {
    this.synthese?.getVoices(); // Chrome charge la liste des voix au premier appel
  }

  dire(texte: string): void {
    if (!this.active() || !this.synthese) return;
    this.synthese.cancel();
    const message = new SpeechSynthesisUtterance(texte);
    message.lang = 'fr-FR';
    message.voice = this.synthese.getVoices().find((v) => v.lang.startsWith('fr')) ?? null;
    this.synthese.speak(message);
  }

  basculer(): void {
    this.active.update((a) => !a);
    this.active() ? this.dire('Guidage vocal activé') : this.taire();
  }

  taire(): void {
    this.synthese?.cancel();
  }
}
