import { Logger } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { makeItem } from '../../test/fixtures';
import { createRepositoryMock, mockFetchResponse, RepositoryMock } from '../../test/mocks';
import { ItemPricesService, PRICES_URL } from './item-prices.service';

const PRICES = {
  success: true,
  currency: 'EUR',
  items: [
    { market_hash_name: 'AK-47 | Redline (Field-Tested)', volume: 10, price: '13.374' },
    { market_hash_name: 'Kilowatt Case', volume: 500, price: '0.049' },
  ],
};

describe('ItemPricesService', () => {
  let repository: RepositoryMock;
  let service: ItemPricesService;
  let fetchMock: MockInstance<typeof fetch>;

  beforeEach(() => {
    repository = createRepositoryMock();
    service = new ItemPricesService(repository as never);
    fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(mockFetchResponse(PRICES));
    vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  it('updates only CS2 items whose price changed', async () => {
    const changed = makeItem({ classId: '1', name: 'AK-47 | Redline (Field-Tested)', price: 12 });
    const unchanged = makeItem({ classId: '2', name: 'Kilowatt Case', price: 0.049 });
    const unknown = makeItem({ classId: '3', name: 'Unknown', price: 5 });
    repository.findBy.mockResolvedValue([changed, unchanged, unknown]);

    await expect(service.syncPrices()).resolves.toBe(1);

    expect(fetchMock).toHaveBeenCalledWith(PRICES_URL, expect.anything());
    expect(repository.findBy).toHaveBeenCalledWith({ appId: 730 });
    expect(repository.upsert).toHaveBeenCalledWith([{ ...changed, price: 13.374 }], ['classId']);
  });

  it('serves cached prices for CS2 items only', async () => {
    repository.findBy.mockResolvedValue([]);

    expect(service.priceFor(730, 'Kilowatt Case')).toBeUndefined();
    await service.syncPrices();

    expect(service.priceFor(730, 'Kilowatt Case')).toBe(0.049);
    expect(service.priceFor(570, 'Kilowatt Case')).toBeUndefined();
    expect(service.priceFor(730, 'Unknown')).toBeUndefined();
  });

  it('keeps running when the price API fails', async () => {
    fetchMock.mockResolvedValueOnce(mockFetchResponse('Bad gateway', { status: 502 }));
    await expect(service.syncPrices()).resolves.toBe(0);

    fetchMock.mockResolvedValueOnce(mockFetchResponse({ success: false }));
    await expect(service.syncPrices()).resolves.toBe(0);

    expect(repository.upsert).not.toHaveBeenCalled();
  });

  it('starts a sync on application bootstrap without blocking it', () => {
    const sync = vi.spyOn(service, 'syncPrices').mockResolvedValue(0);

    service.onApplicationBootstrap();

    expect(sync).toHaveBeenCalledTimes(1);
  });
});
