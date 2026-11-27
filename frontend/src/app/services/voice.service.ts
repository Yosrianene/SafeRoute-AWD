import { Injectable } from '@angular/core';

/**
 * VoiceService — Solution définitive SANS dépendance externe
 *
 * Stratégie par ordre de priorité :
 *  1. Web Speech API avec n'importe quelle voix disponible (Windows/Edge)
 *  2. Sons de navigation Web Audio API (chimes directionnels)
 *  3. Affichage visuel du texte (HUD navigation — déjà implémenté)
 *
 * Fix principal : Edge/Windows a des voix mais il faut attendre
 * l'événement onvoiceschanged avant d'appeler getVoices().
 */
@Injectable({ providedIn: 'root' })
export class VoiceService {

  public isVoiceEnabled   = true;
  public isPlayingAudio   = false;
  public lastSpokenText   = '';
  public showSpeechHud    = true;

  private audioCtx: AudioContext | null = null;
  private hudTimer: any = null;
  private voicesReady: boolean = false;
  private pendingText: string | null = null;

  constructor() {
    this._initVoices();
  }

  // ══════════════════════════════════════════════════════════════════════════
  // Initialisation des voix (attendre onvoiceschanged)
  // ══════════════════════════════════════════════════════════════════════════
  private _initVoices(): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    const synth = window.speechSynthesis;

    if (synth.getVoices().length > 0) {
      this.voicesReady = true;
      return;
    }

    synth.onvoiceschanged = () => {
      this.voicesReady = true;
      const voices = synth.getVoices();
      console.log('[Voice] Voix chargées :', voices.map(v => `${v.name} (${v.lang})`).join(' | '));
      if (this.pendingText) {
        const txt = this.pendingText;
        this.pendingText = null;
        this._doSpeak(txt);
      }
    };
  }

  // ══════════════════════════════════════════════════════════════════════════
  // unlock() — débloquer AudioContext lors d'un geste utilisateur
  // ══════════════════════════════════════════════════════════════════════════
  unlock(): void {
    this._ctx();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.resume();
    }
  }

  // ══════════════════════════════════════════════════════════════════════════
  // playBeep() — beep ultra simple 440Hz (test rapide)
  // ══════════════════════════════════════════════════════════════════════════
  playBeep(): void {
    try {
      const A = (window as any).AudioContext || (window as any).webkitAudioContext;
      if (!A) { alert('Web Audio API non disponible dans ce navigateur'); return; }
      const ctx = new A();
      const osc = ctx.createOscillator();
      const g   = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 440;
      g.gain.setValueAtTime(0.8, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.0);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 1.0);
      console.log('[Voice] Beep joué, ctx.state=', ctx.state);
    } catch(e) {
      console.error('[Voice] playBeep erreur:', e);
      alert('Erreur audio: ' + e);
    }
  }

  // ══════════════════════════════════════════════════════════════════════════
  // playChime() — ding-dong 3 notes (100% offline, Web Audio API)
  // ══════════════════════════════════════════════════════════════════════════
  playChime(): void {
    const ctx = this._ctx();
    if (!ctx) return;
    const t = ctx.currentTime;
    this._note(ctx, 880, t, 0.6);
    this._note(ctx, 659, t + 0.22, 0.5);
    this._note(ctx, 523, t + 0.44, 0.45);
  }

  playTurnLeft(): void {
    const ctx = this._ctx();
    if (!ctx) return;
    const t = ctx.currentTime;
    this._note(ctx, 523, t, 0.5);
    this._note(ctx, 440, t + 0.18, 0.45);
    this._note(ctx, 370, t + 0.36, 0.4);
  }

  playTurnRight(): void {
    const ctx = this._ctx();
    if (!ctx) return;
    const t = ctx.currentTime;
    this._note(ctx, 440, t, 0.5);
    this._note(ctx, 523, t + 0.18, 0.5);
    this._note(ctx, 659, t + 0.36, 0.5);
  }

  playArrival(): void {
    const ctx = this._ctx();
    if (!ctx) return;
    const t = ctx.currentTime;
    this._note(ctx, 523, t, 0.6);
    this._note(ctx, 659, t + 0.18, 0.6);
    this._note(ctx, 784, t + 0.36, 0.6);
    this._note(ctx, 1047, t + 0.54, 0.7);
  }

  private _note(ctx: AudioContext, hz: number, start: number, vol: number = 0.5): void {
    try {
      const osc  = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = hz;
      gain.gain.setValueAtTime(vol, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.65);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.7);
    } catch {}
  }

  private _ctx(): AudioContext | null {
    try {
      if (!this.audioCtx) {
        const A = (window as any).AudioContext || (window as any).webkitAudioContext;
        if (!A) return null;
        this.audioCtx = new A();
      }
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().then(() => console.log('[Voice] AudioContext resumed'));
      }
      console.log('[Voice] AudioContext state:', this.audioCtx.state);
      return this.audioCtx;
    } catch { return null; }
  }

  // ══════════════════════════════════════════════════════════════════════════
  // speak() — TTS avec Web Speech API + fallback son + HUD visuel
  // ══════════════════════════════════════════════════════════════════════════
  speak(text: string): void {
    if (!this.isVoiceEnabled || !text?.trim()) return;

    // Toujours afficher dans le HUD (garantie visuelle)
    this.lastSpokenText = text;
    this.showSpeechHud  = true;
    this.isPlayingAudio = true;
    clearTimeout(this.hudTimer);
    this.hudTimer = setTimeout(() => { this.showSpeechHud = false; }, 8000);

    // Jouer un son contextuel selon le texte
    this._playContextualSound(text);

    // Essayer Web Speech API
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      if (this.voicesReady) {
        this._doSpeak(text);
      } else {
        this.pendingText = text;
        window.speechSynthesis.getVoices(); // déclencher le chargement
        setTimeout(() => {
          if (this.pendingText === text) {
            this.pendingText = null;
            this.voicesReady = true;
            this._doSpeak(text);
          }
        }, 1500);
      }
    }
  }

  private _playContextualSound(text: string): void {
    const lower = text.toLowerCase();
    if (lower.includes('gauche')) {
      this.playTurnLeft();
    } else if (lower.includes('droite')) {
      this.playTurnRight();
    } else if (lower.includes('arrivé') || lower.includes('destination')) {
      this.playArrival();
    } else {
      this.playChime();
    }
  }

  private _doSpeak(text: string): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    const synth = window.speechSynthesis;

    try {
      if (synth.speaking || synth.pending) {
        synth.cancel();
        setTimeout(() => this._speakNow(synth, text), 80);
        return;
      }
    } catch {}

    this._speakNow(synth, text);
  }

  private _speakNow(synth: SpeechSynthesis, text: string): void {
    const voices = synth.getVoices();

    const best = voices.find(v => v.lang === 'fr-FR' && v.localService)
              || voices.find(v => v.lang === 'fr-FR')
              || voices.find(v => v.lang.startsWith('fr'))
              || voices.find(v => v.name.toLowerCase().includes('microsoft'))
              || voices.find(v => v.localService)
              || voices[0]
              || null;

    console.log('[Voice] Voix disponibles :', voices.length, '| Choisie :', best ? `${best.name} (${best.lang})` : 'défaut');

    const u = new SpeechSynthesisUtterance(text);
    u.rate   = 0.85;
    u.pitch  = 1.1;
    u.volume = 1.0;

    if (best) {
      u.voice = best;
      u.lang  = best.lang;
    } else {
      u.lang = 'fr-FR';
    }

    u.onstart = () => { this.isPlayingAudio = true; };
    u.onend   = () => {
      this.isPlayingAudio = false;
      clearTimeout(this.hudTimer);
      this.hudTimer = setTimeout(() => { this.showSpeechHud = false; }, 4000);
    };
    u.onerror = (e) => {
      this.isPlayingAudio = false;
      console.warn('[Voice] ❌ TTS error:', e.error);
    };

    try {
      synth.speak(u);
      // Workaround Edge : débloquer si bloqué après 200ms
      setTimeout(() => {
        try {
          if (synth.paused) synth.resume();
        } catch {}
      }, 200);
    } catch (err) {
      console.warn('[Voice] speak() exception:', err);
    }
  }

  // ══════════════════════════════════════════════════════════════════════════
  // toggleVoice()
  // ══════════════════════════════════════════════════════════════════════════
  toggleVoice(): boolean {
    this.isVoiceEnabled = !this.isVoiceEnabled;
    if (this.isVoiceEnabled) {
      this.playChime();
      this.speak('Guidage vocal activé.');
    } else {
      try {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
      } catch {}
      this.showSpeechHud = this.isPlayingAudio = false;
    }
    return this.isVoiceEnabled;
  }

  getDiagnostics(): string {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return '❌ Web Speech API non disponible';
    }
    const voices = window.speechSynthesis.getVoices();
    const frVoices = voices.filter(v => v.lang.startsWith('fr'));
    return `${voices.length} voix | ${frVoices.length} françaises | Prêt: ${this.voicesReady}`;
  }
}
