export type Role = 'ADMIN' | 'ITEMS_MANAGER' | 'USER';

export interface User {
  steamId: string;
  roles: Role[];
  createdAt: string;
}

export interface AuthOptions {
  demo: boolean;
}

export interface Item {
  classId: string;
  name: string;
  appId: number;
  icon: string;
  color: string | null;
  price: number | null;
}

export interface InventoryItem {
  quantity: number;
  item: Item;
}

export interface InventorySummary {
  id: string;
  botSteamId: string;
  appId: number;
  contextId: number;
  refreshedAt: string;
  count: number;
  worth: number;
}

export interface Inventory extends InventorySummary {
  items: InventoryItem[];
}

export interface Bot {
  steamId: string;
  name: string;
  login: string;
  tradeLink: string;
  is2FA: boolean;
  isOnline: boolean;
  ownerSteamId: string;
  inventories: InventorySummary[];
}

export type BotInput = Pick<Bot, 'steamId' | 'name' | 'login' | 'tradeLink' | 'is2FA' | 'isOnline'>;
