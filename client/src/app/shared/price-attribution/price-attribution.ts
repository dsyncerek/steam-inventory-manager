import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Credit for the price data, which the TastyRock price API asks to show wherever its prices appear. */
@Component({
  selector: 'app-price-attribution',
  template: `Prices in USD · Data by <a href="https://tastyrock.com" target="_blank" rel="noopener">TastyRock</a>`,
  styles: `
    :host {
      display: block;
      text-align: center;
      color: var(--mat-sys-on-surface-variant);
      font: var(--mat-sys-body-small);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PriceAttribution {}
