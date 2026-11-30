import {
  BadGatewayException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import {
  aggregateInventory,
  SteamInventoryItem,
  SteamInventoryPage,
  steamInventoryPageSchema,
} from './steam-inventory';

const PAGE_SIZE = 2000;

@Injectable()
export class SteamApiService {
  private readonly baseUrl = 'https://steamcommunity.com';

  async getInventory(steamId: string, appId: number, contextId: number): Promise<SteamInventoryItem[]> {
    const assets: NonNullable<SteamInventoryPage['assets']> = [];
    const descriptions: NonNullable<SteamInventoryPage['descriptions']> = [];
    let startAssetId: string | undefined;

    do {
      const page = await this.getInventoryPage(steamId, appId, contextId, startAssetId);
      assets.push(...(page.assets ?? []));
      descriptions.push(...(page.descriptions ?? []));
      startAssetId = page.more_items ? page.last_assetid : undefined;
    } while (startAssetId);

    return aggregateInventory(assets, descriptions);
  }

  private async getInventoryPage(
    steamId: string,
    appId: number,
    contextId: number,
    startAssetId?: string,
  ): Promise<SteamInventoryPage> {
    const url = new URL(`/inventory/${steamId}/${appId}/${contextId}`, this.baseUrl);
    url.searchParams.set('l', 'english');
    url.searchParams.set('count', String(PAGE_SIZE));

    if (startAssetId) {
      url.searchParams.set('start_assetid', startAssetId);
    }

    let response: Response;

    try {
      response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    } catch {
      throw new BadGatewayException('Steam is not responding, try again later');
    }

    switch (response.status) {
      case 200:
        break;
      case 401:
      case 403:
        throw new UnprocessableEntityException('Steam inventory is private or unavailable for this game');
      case 404:
        throw new NotFoundException('Steam profile or inventory not found');
      case 429:
        throw new ServiceUnavailableException('Steam rate limit reached, try again in a minute');
      default:
        throw new BadGatewayException(`Steam responded with status ${response.status}`);
    }

    const result = steamInventoryPageSchema.safeParse(await response.json().catch(() => null));

    if (!result.success) {
      throw new BadGatewayException('Unexpected response from Steam');
    }

    return result.data;
  }
}
