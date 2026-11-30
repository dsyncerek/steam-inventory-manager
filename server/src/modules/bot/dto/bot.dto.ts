import { InventorySummaryDto, toInventorySummary } from '../../inventory/dto/inventory.dto';
import { Bot } from '../entity/bot.entity';

export class BotDto {
  steamId: string;
  name: string;
  login: string;
  tradeLink: string;
  is2FA: boolean;
  isOnline: boolean;
  ownerSteamId: string;
  inventories: InventorySummaryDto[];
}

export function toBotDto({ inventories = [], owner: _owner, ...bot }: Bot): BotDto {
  return {
    ...bot,
    inventories: [...inventories]
      .sort((a, b) => a.appId - b.appId || a.contextId - b.contextId)
      .map(toInventorySummary),
  };
}
