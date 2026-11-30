import { ConflictException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BOT_ID, INVENTORY_ID, makeInventory } from '../../test/fixtures';
import { createDataSourceMock, createRepositoryMock, RepositoryMock } from '../../test/mocks';
import { Item } from '../item/entity/item.entity';
import { ItemPricesService } from '../item/item-prices.service';
import { SteamApiService } from '../steam/steam-api.service';
import { SteamInventoryItem } from '../steam/steam-inventory';
import { InventoryItem } from './entity/inventory-item.entity';
import { Inventory } from './entity/inventory.entity';
import { InventoryService } from './inventory.service';

const STEAM_ITEMS: SteamInventoryItem[] = [
  { classId: '1', name: 'Priced', icon: 'a', color: 'ffffff', quantity: 2 },
  { classId: '2', name: 'Unpriced', icon: 'b', color: null, quantity: 1 },
];

describe('InventoryService', () => {
  let repository: RepositoryMock;
  let dataSource: ReturnType<typeof createDataSourceMock>;
  let steamApi: { getInventory: ReturnType<typeof vi.fn> };
  let service: InventoryService;

  beforeEach(() => {
    repository = createRepositoryMock();
    dataSource = createDataSourceMock();
    steamApi = { getInventory: vi.fn().mockResolvedValue(STEAM_ITEMS) };
    const prices = { priceFor: vi.fn((_appId: number, name: string) => (name === 'Priced' ? 1.5 : undefined)) };

    service = new InventoryService(
      repository as never,
      dataSource as never,
      steamApi as unknown as SteamApiService,
      prices as unknown as ItemPricesService,
    );
  });

  it('finds inventories of a bot with their items', async () => {
    repository.find.mockResolvedValue([makeInventory()]);

    await service.findByBot(BOT_ID);

    expect(repository.find).toHaveBeenCalledWith(
      expect.objectContaining({ where: { botSteamId: BOT_ID }, relations: { items: { item: true } } }),
    );
  });

  it('finds inventories of all bots of a user', async () => {
    repository.find.mockResolvedValue([]);

    await service.findByOwner('76561198000000001');

    expect(repository.find).toHaveBeenCalledWith(
      expect.objectContaining({ where: { bot: { ownerSteamId: '76561198000000001' } } }),
    );
  });

  it('throws NotFoundException for a missing inventory', async () => {
    repository.findOne.mockResolvedValue(null);

    await expect(service.findOne(INVENTORY_ID)).rejects.toThrow(NotFoundException);
  });

  describe('create', () => {
    const data = { botSteamId: BOT_ID, appId: 730, contextId: 2 };

    it('rejects an inventory that is already added', async () => {
      repository.existsBy.mockResolvedValue(true);

      await expect(service.create(data)).rejects.toThrow(ConflictException);
      expect(steamApi.getInventory).not.toHaveBeenCalled();
    });

    it('fetches the Steam inventory and saves it in a transaction', async () => {
      const created = makeInventory();
      repository.existsBy.mockResolvedValue(false);
      repository.findOne.mockResolvedValue(created);
      dataSource.manager.save.mockResolvedValue({ id: INVENTORY_ID, appId: 730 });

      await expect(service.create(data)).resolves.toBe(created);

      expect(steamApi.getInventory).toHaveBeenCalledWith(BOT_ID, 730, 2);
      expect(dataSource.manager.save).toHaveBeenCalledWith(Inventory, expect.objectContaining(data));
      expect(dataSource.manager.insert).toHaveBeenCalledWith(InventoryItem, [
        { inventoryId: INVENTORY_ID, itemClassId: '1', quantity: 2 },
        { inventoryId: INVENTORY_ID, itemClassId: '2', quantity: 1 },
      ]);
    });

    it('never overwrites known prices with unknown ones', async () => {
      repository.existsBy.mockResolvedValue(false);
      repository.findOne.mockResolvedValue(makeInventory());
      dataSource.manager.save.mockResolvedValue({ id: INVENTORY_ID, appId: 730 });

      await service.create(data);

      expect(dataSource.manager.upsert).toHaveBeenCalledTimes(2);
      expect(dataSource.manager.upsert).toHaveBeenNthCalledWith(
        1,
        Item,
        [{ classId: '1', name: 'Priced', appId: 730, icon: 'a', color: 'ffffff', price: 1.5 }],
        ['classId'],
      );
      expect(dataSource.manager.upsert).toHaveBeenNthCalledWith(
        2,
        Item,
        [{ classId: '2', name: 'Unpriced', appId: 730, icon: 'b', color: null }],
        ['classId'],
      );
    });
  });

  it('refresh replaces items in a transaction and bumps refreshedAt', async () => {
    const inventory = makeInventory();
    repository.findOne.mockResolvedValue(inventory);

    await service.refresh(inventory);

    expect(dataSource.transaction).toHaveBeenCalledTimes(1);
    expect(dataSource.manager.delete).toHaveBeenCalledWith(InventoryItem, { inventoryId: INVENTORY_ID });
    expect(dataSource.manager.update).toHaveBeenCalledWith(
      Inventory,
      { id: INVENTORY_ID },
      { refreshedAt: expect.any(Date) as Date },
    );
    expect(dataSource.manager.insert).toHaveBeenCalledWith(InventoryItem, expect.any(Array));
  });

  it('does not touch the database when Steam fails during refresh', async () => {
    steamApi.getInventory.mockRejectedValue(new Error('Steam is down'));

    await expect(service.refresh(makeInventory())).rejects.toThrow('Steam is down');
    expect(dataSource.transaction).not.toHaveBeenCalled();
  });

  it('removes an inventory', async () => {
    await service.remove(INVENTORY_ID);

    expect(repository.delete).toHaveBeenCalledWith({ id: INVENTORY_ID });
  });
});
