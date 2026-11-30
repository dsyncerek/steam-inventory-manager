import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { z } from 'zod';
import { chunk } from '../../common/chunk';
import { Item } from './entity/item.entity';

export const PRICES_URL = 'https://market.csgo.com/api/v2/prices/EUR.json';
export const PRICED_APP_ID = 730;

const SYNC_INTERVAL_MS = 6 * 60 * 60 * 1000;

const pricesResponseSchema = z.object({
  success: z.literal(true),
  items: z.array(z.object({ market_hash_name: z.string(), price: z.coerce.number().nonnegative() })),
});

@Injectable()
export class ItemPricesService implements OnApplicationBootstrap {
  private readonly logger = new Logger(ItemPricesService.name);
  private prices = new Map<string, number>();

  constructor(@InjectRepository(Item) private readonly itemRepository: Repository<Item>) {}

  onApplicationBootstrap(): void {
    void this.syncPrices();
  }

  priceFor(appId: number, name: string): number | undefined {
    return appId === PRICED_APP_ID ? this.prices.get(name) : undefined;
  }

  @Interval(SYNC_INTERVAL_MS)
  async syncPrices(): Promise<number> {
    try {
      this.prices = await this.fetchPrices();
      const updated = await this.applyPrices();
      this.logger.log(`Loaded ${this.prices.size} prices, updated ${updated} items`);
      return updated;
    } catch (error) {
      this.logger.error(`Price sync failed: ${error instanceof Error ? error.message : String(error)}`);
      return 0;
    }
  }

  private async fetchPrices(): Promise<Map<string, number>> {
    const response = await fetch(PRICES_URL, { signal: AbortSignal.timeout(60_000) });

    if (!response.ok) {
      throw new Error(`Price API responded with status ${response.status}`);
    }

    const { items } = pricesResponseSchema.parse(await response.json());
    return new Map(items.map(item => [item.market_hash_name, item.price]));
  }

  private async applyPrices(): Promise<number> {
    const items = await this.itemRepository.findBy({ appId: PRICED_APP_ID });

    const changed = items.flatMap(item => {
      const price = this.prices.get(item.name);
      return price === undefined || price === item.price ? [] : [{ ...item, price }];
    });

    for (const batch of chunk(changed, 1000)) {
      await this.itemRepository.upsert(batch, ['classId']);
    }

    return changed.length;
  }
}
