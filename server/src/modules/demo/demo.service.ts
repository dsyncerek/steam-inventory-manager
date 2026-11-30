import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, In } from 'typeorm';
import { Env } from '../../config/env';
import { Bot } from '../bot/entity/bot.entity';
import { InventoryItem } from '../inventory/entity/inventory-item.entity';
import { Inventory } from '../inventory/entity/inventory.entity';
import { Item } from '../item/entity/item.entity';
import { User } from '../user/entity/user.entity';
import { DEMO_APP_ID, DEMO_BOTS, DEMO_CONTEXT_ID, DEMO_USER_STEAM_ID } from './demo.constants';
import { DEMO_ITEMS } from './demo-items';

@Injectable()
export class DemoService implements OnApplicationBootstrap {
  private readonly logger = new Logger(DemoService.name);

  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly config: ConfigService<Env, true>,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.resetIfEnabled();
  }

  @Cron(CronExpression.EVERY_HOUR)
  async resetIfEnabled(): Promise<void> {
    if (this.config.get('DEMO_MODE', { infer: true })) {
      await this.reset();
      this.logger.log('Demo data has been reset');
    }
  }

  async reset(): Promise<void> {
    await this.dataSource.transaction(async manager => {
      await manager
        .createQueryBuilder()
        .insert()
        .into(Item)
        .values(DEMO_ITEMS.map(item => ({ ...item, appId: DEMO_APP_ID })))
        .orIgnore()
        .execute();

      await manager.delete(User, { steamId: DEMO_USER_STEAM_ID });
      await manager.delete(Bot, { steamId: In(DEMO_BOTS.map(bot => bot.steamId)) });
      await manager.insert(User, { steamId: DEMO_USER_STEAM_ID });

      for (const { itemRange, ...bot } of DEMO_BOTS) {
        await manager.insert(Bot, { ...bot, ownerSteamId: DEMO_USER_STEAM_ID });

        const inventory = await manager.save(Inventory, {
          botSteamId: bot.steamId,
          appId: DEMO_APP_ID,
          contextId: DEMO_CONTEXT_ID,
          refreshedAt: new Date(),
        });

        await manager.insert(
          InventoryItem,
          DEMO_ITEMS.slice(...itemRange).map((item, index) => ({
            inventoryId: inventory.id,
            itemClassId: item.classId,
            quantity: item.price < 1 ? (index % 4) + 2 : 1,
          })),
        );
      }
    });
  }
}
