import { Component } from '@angular/core';

// Logo SafeRoute (design de Yosri) : bouclier vert traversé par une route
@Component({
  selector: 'app-logo',
  template: `
    <span class="bouclier">
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M12 2L3 6V12C3 17.5 6.8 22.3 12 24C17.2 22.3 21 17.5 21 12V6L12 2Z"
          fill="rgba(255, 255, 255, 0.22)"
          stroke="#fff"
          stroke-width="1.8"
          stroke-linejoin="round"
        />
        <path
          d="M8 17C8 14 11 13.5 12 12C13 10.5 16 10 16 7"
          stroke="#fff"
          stroke-width="2.2"
          stroke-linecap="round"
        />
        <circle cx="16" cy="7" r="2.4" fill="#facc15" stroke="#fff" stroke-width="1.2" />
        <circle cx="8" cy="17" r="1.8" fill="#fff" />
      </svg>
    </span>
    <span>
      <span class="nom">Safe<b>Route</b></span>
      <small>GPS &amp; Mobilité Sécurisée</small>
    </span>
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      gap: 12px;
      color: var(--sr-text);
    }
    .bouclier {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 46px;
      height: 46px;
      border-radius: 14px;
      background: linear-gradient(135deg, #059669, #10b981 60%, #34d399);
      box-shadow: 0 6px 18px rgba(16, 185, 129, 0.35);
    }
    .nom {
      font-size: 20px;
      font-weight: 800;
      letter-spacing: -0.02em;
      line-height: 1.1;
    }
    b {
      color: var(--sr-primary);
    }
    small {
      display: block;
      color: var(--sr-muted);
      font-size: 11px;
      font-weight: 600;
    }
  `,
})
export class Logo {}
