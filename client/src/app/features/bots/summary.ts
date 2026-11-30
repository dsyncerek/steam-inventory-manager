import { Bot } from '../../core/models';

export interface BotsSummary {
  bots: number;
  inventories: number;
  items: number;
  worth: number;
  games: number[];
}

export function summarizeBots(bots: readonly Bot[]): BotsSummary {
  const inventories = bots.flatMap(bot => bot.inventories);

  return {
    bots: bots.length,
    inventories: inventories.length,
    items: inventories.reduce((sum, inventory) => sum + inventory.count, 0),
    worth: Math.round(inventories.reduce((sum, inventory) => sum + inventory.worth, 0) * 100) / 100,
    games: [...new Set(inventories.map(inventory => inventory.appId))].sort((a, b) => a - b),
  };
}
