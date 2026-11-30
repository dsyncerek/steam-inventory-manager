import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { Router, RouterLink } from '@angular/router';
import { Bot } from '../../../core/models';
import { Notifier } from '../../../core/notifier';
import { ConfirmDialog } from '../../../shared/confirm-dialog/confirm-dialog';
import { steamProfileUrl } from '../../../shared/steam';
import { InventoryTabs } from '../../inventory/inventory-tabs/inventory-tabs';
import { BotFormDialog } from '../bot-form-dialog/bot-form-dialog';
import { BotsStore } from '../bots.store';

@Component({
  selector: 'app-bot-card',
  imports: [RouterLink, MatButtonModule, MatIcon, MatMenuModule, CurrencyPipe, InventoryTabs],
  templateUrl: './bot-card.html',
  styleUrl: './bot-card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BotCard {
  private readonly store = inject(BotsStore);
  private readonly router = inject(Router);
  private readonly notifier = inject(Notifier);
  private readonly confirmDialog = inject(ConfirmDialog);
  private readonly botForm = inject(BotFormDialog);

  readonly bot = input.required<Bot>();
  readonly expanded = input(false);

  protected readonly profileUrl = computed(() => steamProfileUrl(this.bot().steamId));
  protected readonly worth = computed(() =>
    this.bot().inventories.reduce((sum, inventory) => sum + inventory.worth, 0),
  );
  protected readonly busy = computed(() => this.store.isBusy(this.bot().steamId));

  protected edit(): void {
    this.botForm.open(this.bot());
  }

  protected async remove(): Promise<void> {
    const { steamId, name } = this.bot();
    const confirmed = await this.confirmDialog.confirm({
      title: 'Delete bot?',
      message: `${name || steamId} and all of its inventories will be removed. This cannot be undone.`,
      confirmLabel: 'Delete',
    });

    if (!confirmed) {
      return;
    }

    try {
      await this.store.remove(steamId);
      this.notifier.success('Bot has been deleted');

      if (this.expanded()) {
        await this.router.navigateByUrl('/bots');
      }
    } catch (error) {
      this.notifier.error(error);
    }
  }
}
