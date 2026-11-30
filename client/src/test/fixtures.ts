import { Bot, Inventory, InventorySummary, Item, User } from '../app/core/models';

export const USER_ID = '76561198000000001';
export const BOT_ID = '76561198000000101';
export const INVENTORY_ID = 'inv-1';

export function makeUser(overrides: Partial<User> = {}): User {
  return { steamId: USER_ID, roles: ['USER'], createdAt: '2026-01-01T00:00:00Z', ...overrides };
}

export function makeItem(overrides: Partial<Item> = {}): Item {
  return {
    classId: '1001',
    name: 'AK-47 | Redline (Field-Tested)',
    appId: 730,
    icon: 'icon-hash',
    color: 'd32ce6',
    price: 12.5,
    ...overrides,
  };
}

export function makeSummary(overrides: Partial<InventorySummary> = {}): InventorySummary {
  return {
    id: INVENTORY_ID,
    botSteamId: BOT_ID,
    appId: 730,
    contextId: 2,
    refreshedAt: '2026-11-30T12:00:00Z',
    count: 3,
    worth: 25,
    ...overrides,
  };
}

export function makeInventory(overrides: Partial<Inventory> = {}): Inventory {
  return {
    ...makeSummary(),
    items: [
      { quantity: 2, item: makeItem() },
      { quantity: 1, item: makeItem({ classId: '1002', name: 'Case', price: null, color: null }) },
    ],
    ...overrides,
  };
}

export function makeBot(overrides: Partial<Bot> = {}): Bot {
  return {
    steamId: BOT_ID,
    name: 'Storage',
    login: 'storage_bot',
    tradeLink: '',
    is2FA: true,
    isOnline: false,
    ownerSteamId: USER_ID,
    inventories: [makeSummary()],
    ...overrides,
  };
}
