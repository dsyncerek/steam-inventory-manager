import { Bot } from '../bot/entity/bot.entity';

export const DEMO_USER_STEAM_ID = '76561190000000000';

export const DEMO_APP_ID = 730;
export const DEMO_CONTEXT_ID = 2;

type DemoBot = Omit<Bot, 'ownerSteamId' | 'owner' | 'inventories'> & { itemRange: [number, number] };

export const DEMO_BOTS: DemoBot[] = [
  {
    steamId: '76561190000000001',
    name: 'Storage',
    login: 'sim_storage',
    tradeLink: 'https://steamcommunity.com/tradeoffer/new/?partner=1&token=demo0001',
    is2FA: true,
    isOnline: true,
    itemRange: [0, 22],
  },
  {
    steamId: '76561190000000002',
    name: 'Trader',
    login: 'sim_trader',
    tradeLink: 'https://steamcommunity.com/tradeoffer/new/?partner=2&token=demo0002',
    is2FA: true,
    isOnline: false,
    itemRange: [18, 40],
  },
  {
    steamId: '76561190000000003',
    name: 'Vault',
    login: 'sim_vault',
    tradeLink: '',
    is2FA: false,
    isOnline: false,
    itemRange: [36, 48],
  },
];
