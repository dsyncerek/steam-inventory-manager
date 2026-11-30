import { RolesEnum } from '../modules/access-control/roles.enum';
import { Bot } from '../modules/bot/entity/bot.entity';
import { InventoryItem } from '../modules/inventory/entity/inventory-item.entity';
import { Inventory } from '../modules/inventory/entity/inventory.entity';
import { Item } from '../modules/item/entity/item.entity';
import { User } from '../modules/user/entity/user.entity';

export const USER_ID = '76561198000000001';
export const OTHER_USER_ID = '76561198000000002';
export const ADMIN_ID = '76561198000000099';
export const BOT_ID = '76561198000000101';
export const INVENTORY_ID = '0f8fad5b-d9cb-469f-a165-70867728950e';

export function makeUser(overrides: Partial<User> = {}): User {
  return Object.assign(new User(), {
    steamId: USER_ID,
    roles: [RolesEnum.User],
    createdAt: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  });
}

export function makeItem(overrides: Partial<Item> = {}): Item {
  return Object.assign(new Item(), {
    classId: '1001',
    name: 'AK-47 | Redline (Field-Tested)',
    appId: 730,
    icon: 'icon-hash',
    color: 'd32ce6',
    price: 12.5,
    ...overrides,
  });
}

export function makeInventory(overrides: Partial<Inventory> = {}): Inventory {
  return Object.assign(new Inventory(), {
    id: INVENTORY_ID,
    botSteamId: BOT_ID,
    appId: 730,
    contextId: 2,
    refreshedAt: new Date('2026-01-02T00:00:00Z'),
    items: [],
    ...overrides,
  });
}

export function makeInventoryItem(item: Item, quantity = 1): InventoryItem {
  return Object.assign(new InventoryItem(), { quantity, item, itemClassId: item.classId });
}

export function makeBot(overrides: Partial<Bot> = {}): Bot {
  return Object.assign(new Bot(), {
    steamId: BOT_ID,
    name: 'Storage',
    login: 'storage',
    tradeLink: '',
    is2FA: false,
    isOnline: true,
    ownerSteamId: USER_ID,
    inventories: [],
    ...overrides,
  });
}
