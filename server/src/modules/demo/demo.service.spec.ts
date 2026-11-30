import { Logger } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createDataSourceMock } from '../../test/mocks';
import { Bot } from '../bot/entity/bot.entity';
import { InventoryItem } from '../inventory/entity/inventory-item.entity';
import { Inventory } from '../inventory/entity/inventory.entity';
import { User } from '../user/entity/user.entity';
import { DEMO_BOTS, DEMO_USER_STEAM_ID } from './demo.constants';
import { DEMO_ITEMS } from './demo-items';
import { DemoService } from './demo.service';

describe('DemoService', () => {
  let dataSource: ReturnType<typeof createDataSourceMock>;
  let demoMode: boolean;
  let service: DemoService;

  beforeEach(() => {
    dataSource = createDataSourceMock();
    dataSource.manager.save.mockImplementation((_entity: unknown, data: object) => ({ id: 'inventory-id', ...data }));
    demoMode = true;
    service = new DemoService(dataSource as never, { get: () => demoMode } as never);
    vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
  });

  it('does nothing when demo mode is disabled', async () => {
    demoMode = false;

    await service.onApplicationBootstrap();

    expect(dataSource.transaction).not.toHaveBeenCalled();
  });

  it('recreates the demo user with bots and inventories in one transaction', async () => {
    await service.resetIfEnabled();

    const { manager } = dataSource;
    expect(dataSource.transaction).toHaveBeenCalledTimes(1);
    expect(manager.queryBuilder.orIgnore).toHaveBeenCalled();
    expect(manager.delete).toHaveBeenCalledWith(User, { steamId: DEMO_USER_STEAM_ID });
    expect(manager.insert).toHaveBeenCalledWith(User, { steamId: DEMO_USER_STEAM_ID });

    for (const { steamId } of DEMO_BOTS) {
      expect(manager.insert).toHaveBeenCalledWith(
        Bot,
        expect.objectContaining({ steamId, ownerSteamId: DEMO_USER_STEAM_ID }),
      );
      expect(manager.save).toHaveBeenCalledWith(Inventory, expect.objectContaining({ botSteamId: steamId }));
    }

    const insertedItems = manager.insert.mock.calls
      .filter(([entity]) => entity === InventoryItem)
      .flatMap(([, rows]) => rows as { itemClassId: string }[]);
    const knownClassIds = new Set(DEMO_ITEMS.map(item => item.classId));
    expect(insertedItems.length).toBeGreaterThan(0);
    expect(insertedItems.every(row => knownClassIds.has(row.itemClassId))).toBe(true);
  });
});
