import { Component } from '@angular/core';

// Logo SafeRoute : hexagone vert + nom
@Component({
  selector: 'app-logo',
  template: `
    <svg viewBox="0 0 32 32" width="34" height="34" fill="none" aria-hidden="true">
      <path d="M16 2l12 7v14l-12 7-12-7V9z" fill="var(--sr-primary)" />
      <path
        d="M10.5 16.5l4 4 7.5-8.5"
        stroke="#fff"
        stroke-width="2.8"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
    <span>SafeRoute</span>
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      font-size: 20px;
      font-weight: 700;
      letter-spacing: -0.02em;
      color: var(--sr-text);
    }
  `,
})
export class Logo {}
