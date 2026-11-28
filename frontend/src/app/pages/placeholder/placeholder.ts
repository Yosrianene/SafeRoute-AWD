import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { findOtherService } from '../../core/other-services';
import { Icon } from '../../shared/icon';

// Page "Bientôt disponible" commune aux autres services (/app/soon?service=...)
@Component({
  selector: 'app-placeholder',
  imports: [Icon],
  template: `
    <div class="card empty">
      <span class="icon-tile"><app-icon [name]="service()?.icon ?? 'clock'" /></span>
      <h2>{{ service()?.label ?? 'Bientôt disponible' }}</h2>
      <p class="muted">
        Cette fonctionnalité est gérée par un autre microservice — bientôt disponible.
      </p>
    </div>
  `,
})
export class Placeholder {
  private readonly params = toSignal(inject(ActivatedRoute).queryParamMap, { requireSync: true });
  protected readonly service = computed(() => findOtherService(this.params().get('service')));
}
