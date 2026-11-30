import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatProgressBar } from '@angular/material/progress-bar';
import { InventorySummary } from '../../../core/models';
import { Notifier } from '../../../core/notifier';
import { ConfirmDialog } from '../../../shared/confirm-dialog/confirm-dialog';
import { gameName } from '../../../shared/steam';
import { BotsStore } from '../../bots/bots.store';
import { ItemCard } from '../../items/item-card/item-card';

@Component({
  selector: 'app-inventory-panel',
  imports: [ItemCard, MatButtonModule, MatIcon, MatProgressBar, CurrencyPipe, DatePipe, DecimalPipe],
  templateUrl: './inventory-panel.html',
  styleUrl: './inventory-panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InventoryPanel {
  private readonly store = inject(BotsStore);
  private readonly notifier = inject(Notifier);
  private readonly confirmDialog = inject(ConfirmDialog);

  readonly summary = input.required<InventorySummary>();

  protected readonly details = computed(() => this.store.inventory(this.summary().id));
  protected readonly busy = computed(() => this.store.isBusy(this.summary().id));
  protected readonly failed = signal(false);

  constructor() {
    effect(() => {
      const { id } = this.summary();

      if (!untracked(() => this.store.inventory(id))) {
        this.load(id);
      }
    });
  }

  protected load(id = this.summary().id): void {
    this.failed.set(false);
    this.store.loadInventory(id).catch((error: unknown) => {
      this.failed.set(true);
      this.notifier.error(error);
    });
  }

  protected async refresh(): Promise<void> {
    try {
      const inventory = await this.store.refreshInventory(this.summary().id);
      this.notifier.success(`Inventory refreshed: ${inventory.count} items`);
    } catch (error) {
      this.notifier.error(error);
    }
  }

  protected async remove(): Promise<void> {
    const { id, appId, contextId } = this.summary();
    const confirmed = await this.confirmDialog.confirm({
      title: 'Delete inventory?',
      message: `The ${gameName(appId)} inventory (context ${contextId}) will be removed from this bot.`,
      confirmLabel: 'Delete',
    });

    if (!confirmed) {
      return;
    }

    try {
      await this.store.removeInventory(id);
      this.notifier.success('Inventory has been deleted');
    } catch (error) {
      this.notifier.error(error);
    }
  }
}
