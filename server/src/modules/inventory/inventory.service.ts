import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, FindOptionsWhere, Repository } from 'typeorm';
import { chunk } from '../../common/chunk';
import { Item } from '../item/entity/item.entity';
import { ItemPricesService } from '../item/item-prices.service';
import { SteamApiService } from '../steam/steam-api.service';
import { SteamInventoryItem } from '../steam/steam-inventory';
import { CreateInventoryDto } from './dto/create-inventory.dto';
import { InventoryItem } from './entity/inventory-item.entity';
import { Inventory } from './entity/inventory.entity';

const BATCH_SIZE = 1000;

@Injectable()
export class InventoryService {
  constructor(
    @InjectRepository(Inventory) private readonly inventoryRepository: Repository<Inventory>,
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly steamApi: SteamApiService,
    private readonly prices: ItemPricesService,
  ) {}

  async findByOwner(ownerSteamId: string): Promise<Inventory[]> {
    return await this.find({ bot: { ownerSteamId } });
  }

  async findByBot(botSteamId: string): Promise<Inventory[]> {
    return await this.find({ botSteamId });
  }

  async findOne(id: string): Promise<Inventory> {
    const inventory = await this.inventoryRepository.findOne({
      where: { id },
      relations: { bot: true, items: { item: true } },
    });

    if (!inventory) {
      throw new NotFoundException(`Inventory ${id} not found`);
    }

    return inventory;
  }

  async create({ botSteamId, appId, contextId }: CreateInventoryDto): Promise<Inventory> {
    if (await this.inventoryRepository.existsBy({ botSteamId, appId, contextId })) {
      throw new ConflictException(`Inventory ${appId}/${contextId} is already added to this bot`);
    }

    const steamItems = await this.steamApi.getInventory(botSteamId, appId, contextId);

    const id = await this.dataSource.transaction(async manager => {
      const inventory = await manager.save(Inventory, { botSteamId, appId, contextId, refreshedAt: new Date() });
      await this.saveItems(manager, inventory, steamItems);
      return inventory.id;
    });

    return await this.findOne(id);
  }

  async refresh(inventory: Inventory): Promise<Inventory> {
    const steamItems = await this.steamApi.getInventory(inventory.botSteamId, inventory.appId, inventory.contextId);

    await this.dataSource.transaction(async manager => {
      await manager.delete(InventoryItem, { inventoryId: inventory.id });
      await manager.update(Inventory, { id: inventory.id }, { refreshedAt: new Date() });
      await this.saveItems(manager, inventory, steamItems);
    });

    return await this.findOne(inventory.id);
  }

  async remove(id: string): Promise<void> {
    await this.inventoryRepository.delete({ id });
  }

  private async find(where: FindOptionsWhere<Inventory>): Promise<Inventory[]> {
    return await this.inventoryRepository.find({
      where,
      relations: { items: { item: true } },
      order: { appId: 'ASC', contextId: 'ASC' },
    });
  }

  private async saveItems(
    manager: EntityManager,
    { id: inventoryId, appId }: Pick<Inventory, 'id' | 'appId'>,
    steamItems: SteamInventoryItem[],
  ): Promise<void> {
    const items = steamItems.map(({ classId, name, icon, color }): Partial<Item> => {
      const price = this.prices.priceFor(appId, name);
      return price === undefined ? { classId, name, appId, icon, color } : { classId, name, appId, icon, color, price };
    });

    const priced = items.filter(item => item.price !== undefined);
    const unpriced = items.filter(item => item.price === undefined);

    for (const batch of [...chunk(priced, BATCH_SIZE), ...chunk(unpriced, BATCH_SIZE)]) {
      await manager.upsert(Item, batch, ['classId']);
    }

    for (const batch of chunk(steamItems, BATCH_SIZE)) {
      await manager.insert(
        InventoryItem,
        batch.map(({ classId, quantity }) => ({ inventoryId, itemClassId: classId, quantity })),
      );
    }
  }
}
