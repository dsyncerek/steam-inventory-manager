import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { z } from 'zod';
import { chunk } from '../../common/chunk';
import { Item } from './entity/item.entity';

/** CS2, Dota 2, TF2 and Rust: the games the TastyRock price API covers. */
export const PRICED_APP_IDS = [730, 570, 440, 252490] as const;

export const pricesUrl = (appId: number): string => `https://tastyrock.com/api/public/prices/${appId}`;

const SYNC_INTERVAL_MS = 6 * 60 * 60 * 1000;

const pricesResponseSchema = z.object({
  currency: z.literal('USD'),
  // Items Steam has no current price for come without `price_cents`.
  items: z.array(z.object({ market_hash_name: z.string(), price_cents: z.number().int().nonnegative().optional() })),
});

@Injectable()
export class ItemPricesService implements OnApplicationBootstrap {
  private readonly logger = new Logger(ItemPricesService.name);
  private readonly prices = new Map<number, Map<string, number>>();

  constructor(@InjectRepository(Item) private readonly itemRepository: Repository<Item>) {}

  onApplicationBootstrap(): void {
    void this.syncPrices();
  }

  /** Price in USD, or `undefined` when the item has no known price. */
  priceFor(appId: number, name: string): number | undefined {
    return this.prices.get(appId)?.get(name);
  }

  @Interval(SYNC_INTERVAL_MS)
  async syncPrices(): Promise<number> {
    const synced: number[] = [];

    // One game at a time: whole-game downloads are limited to 10 per minute.
    for (const appId of PRICED_APP_IDS) {
      try {
        this.prices.set(appId, await this.fetchPrices(appId));
        synced.push(appId);
      } catch (error) {
        // Keep the previous prices of this game and carry on with the others.
        this.logger.error(
          `Price sync for app ${appId} failed: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }

    if (synced.length === 0) {
      return 0;
    }

    try {
      const updated = await this.applyPrices(synced);
      const loaded = synced.reduce((sum, appId) => sum + (this.prices.get(appId)?.size ?? 0), 0);
      this.logger.log(`Loaded ${loaded} prices for apps ${synced.join(', ')}, updated ${updated} items`);
      return updated;
    } catch (error) {
      this.logger.error(`Saving prices failed: ${error instanceof Error ? error.message : String(error)}`);
      return 0;
    }
  }

  private async fetchPrices(appId: number): Promise<Map<string, number>> {
    const response = await fetch(pricesUrl(appId), { signal: AbortSignal.timeout(60_000) });

    if (!response.ok) {
      throw new Error(`Price API responded with status ${response.status}`);
    }

    const { items } = pricesResponseSchema.parse(await response.json());
    return new Map(
      items.flatMap(item =>
        item.price_cents === undefined ? [] : [[item.market_hash_name, item.price_cents / 100] as const],
      ),
    );
  }

  private async applyPrices(appIds: number[]): Promise<number> {
    const items = await this.itemRepository.findBy({ appId: In(appIds) });

    const changed = items.flatMap(item => {
      const price = this.priceFor(item.appId, item.name);
      return price === undefined || price === item.price ? [] : [{ ...item, price }];
    });

    for (const batch of chunk(changed, 1000)) {
      await this.itemRepository.upsert(batch, ['classId']);
    }

    return changed.length;
  }
}
