import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatTooltip } from '@angular/material/tooltip';
import { Item } from '../../../core/models';
import { steamIconUrl, steamMarketUrl } from '../../../shared/steam';

@Component({
  selector: 'app-item-card',
  imports: [CurrencyPipe, MatTooltip],
  templateUrl: './item-card.html',
  styleUrl: './item-card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ItemCard {
  readonly item = input.required<Item>();
  readonly quantity = input(1);
  readonly eager = input(false);

  protected readonly marketUrl = computed(() => steamMarketUrl(this.item()));
  protected readonly iconUrl = computed(() => steamIconUrl(this.item().icon));
  protected readonly rarityColor = computed(() => {
    const color = this.item().color;
    return color ? `#${color}` : 'var(--mat-sys-outline-variant)';
  });
}
