import { Injectable, computed, signal } from '@angular/core';

/** Lecture à voix haute par le navigateur (aucun service externe). */
@Injectable({ providedIn: 'root' })
export class Voix {
  readonly active = signal(true);
  /** Phrase affichée dans le bandeau, même si l'ordinateur est muet. */
  readonly phrase = signal('');

  private readonly synthese = globalThis.speechSynthesis as SpeechSynthesis | undefined;
  private minuteur?: ReturnType<typeof setTimeout>;
  private readonly voix = signal<SpeechSynthesisVoice[]>([]);
  readonly diagnostic = computed(() => {
    const francaises = this.voix().filter((v) => v.lang.startsWith('fr')).length;
    return `${this.voix().length} voix | ${francaises} françaises`;
  });

  constructor() {
    // Chrome charge la liste des voix après le premier appel
    const lire = () => this.voix.set(this.synthese?.getVoices() ?? []);
    lire();
    this.synthese?.addEventListener?.('voiceschanged', lire);
  }

  dire(texte: string): void {
    if (this.active()) this.parler(texte);
  }

  tester(): void {
    this.parler('Bienvenue sur SafeRoute. Le guidage vocal fonctionne.');
  }

  /** Son simple, pour vérifier le haut-parleur sans passer par la voix. */
  bip(): void {
    const audio = new AudioContext();
    const note = audio.createOscillator();
    const volume = audio.createGain();
    volume.gain.value = 0.2;
    note.frequency.value = 440;
    note.connect(volume).connect(audio.destination);
    note.onended = () => audio.close();
    note.start();
    note.stop(audio.currentTime + 0.4);
  }

  basculer(): void {
    this.active.update((a) => !a);
    this.active() ? this.dire('Guidage vocal activé') : this.taire();
  }

  taire(): void {
    this.synthese?.cancel();
    clearTimeout(this.minuteur);
    this.phrase.set('');
  }

  private parler(texte: string): void {
    this.phrase.set(texte);
    clearTimeout(this.minuteur);
    this.minuteur = setTimeout(() => this.phrase.set(''), Math.max(4000, texte.length * 80));
    if (!this.synthese) return;
    this.synthese.cancel();
    const message = new SpeechSynthesisUtterance(texte);
    message.lang = 'fr-FR';
    message.voice = this.voix().find((v) => v.lang.startsWith('fr')) ?? null;
    this.synthese.speak(message);
  }
}
