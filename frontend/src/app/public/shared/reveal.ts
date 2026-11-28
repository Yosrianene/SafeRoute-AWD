import {
  afterNextRender,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  output,
  signal,
} from '@angular/core';

// Fait apparaître un bloc quand il entre à l'écran : <div appReveal>
@Directive({
  selector: '[appReveal]',
  host: { class: 'pub-reveal', '[class.is-visible]': 'visible()' },
})
export class Reveal {
  readonly revealed = output<void>();
  protected readonly visible = signal(false);

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      if (!('IntersectionObserver' in window)) {
        this.show();
        return;
      }
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            observer.disconnect();
            this.show();
          }
        },
        { rootMargin: '0px 0px -12% 0px' },
      );
      observer.observe(element);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  private show(): void {
    this.visible.set(true);
    this.revealed.emit();
  }
}
