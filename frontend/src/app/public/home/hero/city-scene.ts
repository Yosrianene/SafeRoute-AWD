import {
  afterNextRender,
  Component,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import type { CityEngine } from './city-engine';
import type { RouteKind } from './city-plan';

// Accueille la scène 3D. Three.js n'est téléchargé qu'ici, quand la page est au repos,
// et tout est libéré quand on quitte la page.
@Component({
  selector: 'app-city-scene',
  template: '<canvas #canvas aria-hidden="true"></canvas>',
  styles: `
    :host,
    canvas {
      display: block;
      width: 100%;
      height: 100%;
    }
  `,
})
export class CityScene {
  readonly route = input.required<RouteKind>();
  readonly ready = output<void>();
  readonly failed = output<void>();

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly engine = signal<CityEngine | null>(null);
  private readonly cleanups: (() => void)[] = [];
  private destroyed = false;

  constructor() {
    effect(() => this.engine()?.setRoute(this.route()));

    afterNextRender(() => {
      if ('requestIdleCallback' in window) {
        const id = requestIdleCallback(() => void this.load(), { timeout: 1500 });
        this.cleanups.push(() => cancelIdleCallback(id));
      } else {
        const id = setTimeout(() => void this.load(), 300);
        this.cleanups.push(() => clearTimeout(id));
      }
    });

    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      this.cleanups.forEach((cleanup) => cleanup());
      this.engine()?.dispose();
    });
  }

  private async load(): Promise<void> {
    try {
      const { CityEngine } = await import('./city-engine');
      if (this.destroyed) {
        return;
      }
      const canvas = this.canvas().nativeElement;
      const engine = new CityEngine(canvas);
      this.engine.set(engine);
      this.listen(engine, canvas);
      this.ready.emit();
    } catch {
      this.failed.emit(); // la page garde alors l'illustration statique
    }
  }

  private listen(engine: CityEngine, canvas: HTMLCanvasElement): void {
    const resize = new ResizeObserver(() =>
      engine.resize(this.host.clientWidth, this.host.clientHeight, 0.23),
    );
    resize.observe(this.host);

    // On ne dessine que si la scène est à l'écran et l'onglet affiché
    let onScreen = false;
    const refresh = () => (onScreen && !document.hidden ? engine.start() : engine.stop());
    const visibility = new IntersectionObserver((entries) => {
      onScreen = entries[entries.length - 1].isIntersecting;
      refresh();
    });
    visibility.observe(this.host);

    const move = (event: PointerEvent) =>
      engine.setPointer(
        (event.clientX / innerWidth) * 2 - 1,
        (event.clientY / innerHeight) * 2 - 1,
      );
    const lost = (event: Event) => {
      event.preventDefault();
      engine.stop();
      this.failed.emit();
    };
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('pointermove', move, { passive: true });
    canvas.addEventListener('webglcontextlost', lost);

    this.cleanups.push(() => {
      resize.disconnect();
      visibility.disconnect();
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('pointermove', move);
      canvas.removeEventListener('webglcontextlost', lost);
    });
  }
}
