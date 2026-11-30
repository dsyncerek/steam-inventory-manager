import { Item } from '../core/models';

const KNOWN_GAMES: Record<number, string> = {
  730: 'Counter-Strike 2',
  570: 'Dota 2',
  753: 'Steam',
  252490: 'Rust',
  578080: 'PUBG: Battlegrounds',
  433850: 'H1Z1',
};

export function steamProfileUrl(steamId: string): string {
  return `https://steamcommunity.com/profiles/${steamId}`;
}

export function steamMarketUrl({ appId, name }: Pick<Item, 'appId' | 'name'>): string {
  return `https://steamcommunity.com/market/listings/${appId}/${encodeURIComponent(name)}`;
}

export function steamIconUrl(icon: string, size = 128): string {
  return `https://community.fastly.steamstatic.com/economy/image/${icon}/${size}fx${size}f`;
}

export function gameName(appId: number): string {
  return KNOWN_GAMES[appId] ?? `App ${appId}`;
}

export function gameIconUrl(appId: number): string | null {
  return appId in KNOWN_GAMES ? `/games/${appId}.jpg` : null;
}
