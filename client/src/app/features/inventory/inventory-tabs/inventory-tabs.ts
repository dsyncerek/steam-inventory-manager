import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { Bot } from '../../../core/models';
import { gameIconUrl, gameName } from '../../../shared/steam';
import { AddInventoryDialog } from '../add-inventory-dialog/add-inventory-dialog';
import { InventoryPanel } from '../inventory-panel/inventory-panel';

@Component({
  selector: 'app-inventory-tabs',
  imports: [MatTabsModule, MatButtonModule, MatIcon, InventoryPanel],
  templateUrl: './inventory-tabs.html',
  styleUrl: './inventory-tabs.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InventoryTabs {
  private readonly addInventoryDialog = inject(AddInventoryDialog);

  readonly bot = input.required<Bot>();
  protected readonly gameName = gameName;
  protected readonly gameIconUrl = gameIconUrl;

  protected addInventory(): void {
    this.addInventoryDialog.open(this.bot().steamId);
  }
}
