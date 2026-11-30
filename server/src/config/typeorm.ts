import { join } from 'node:path';
import { DataSourceOptions } from 'typeorm';
import { Bot } from '../modules/bot/entity/bot.entity';
import { InventoryItem } from '../modules/inventory/entity/inventory-item.entity';
import { Inventory } from '../modules/inventory/entity/inventory.entity';
import { Item } from '../modules/item/entity/item.entity';
import { User } from '../modules/user/entity/user.entity';
import { Env } from './env';

export function buildTypeOrmOptions({ DATABASE_URL }: Pick<Env, 'DATABASE_URL'>): DataSourceOptions {
  return {
    type: 'postgres',
    url: DATABASE_URL,
    uuidExtension: 'pgcrypto',
    installExtensions: false,
    entities: [User, Bot, Inventory, InventoryItem, Item],
    migrations: [join(__dirname, '../migrations/*.js')],
    synchronize: false,
  };
}
