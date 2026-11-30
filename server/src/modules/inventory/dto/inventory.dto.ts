import { Item } from '../../item/entity/item.entity';
import { Inventory } from '../entity/inventory.entity';

export class InventorySummaryDto {
  id: string;
  botSteamId: string;
  appId: number;
  contextId: number;
  refreshedAt: Date;
  count: number;
  worth: number;
}

export class InventoryItemDto {
  quantity: number;
  item: Item;
}

export class InventoryDto extends InventorySummaryDto {
  items: InventoryItemDto[];
}

export function toInventorySummary(inventory: Inventory): InventorySummaryDto {
  const items = inventory.items ?? [];

  return {
    id: inventory.id,
    botSteamId: inventory.botSteamId,
    appId: inventory.appId,
    contextId: inventory.contextId,
    refreshedAt: inventory.refreshedAt,
    count: items.reduce((sum, { quantity }) => sum + quantity, 0),
    worth: roundMoney(items.reduce((sum, { quantity, item }) => sum + quantity * (item.price ?? 0), 0)),
  };
}

export function toInventoryDto(inventory: Inventory): InventoryDto {
  const items = (inventory.items ?? [])
    .map(({ quantity, item }) => ({ quantity, item }))
    .sort((a, b) => (b.item.price ?? -1) - (a.item.price ?? -1) || a.item.name.localeCompare(b.item.name));

  return { ...toInventorySummary(inventory), items };
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}
