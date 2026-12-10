import { Logger } from '@nestjs/common';
import { In } from 'typeorm';
import { beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { makeItem } from '../../test/fixtures';
import { createRepositoryMock, mockFetchResponse, RepositoryMock } from '../../test/mocks';
import { ItemPricesService, PRICED_APP_IDS, pricesUrl } from './item-prices.service';

const PRICES: Record<number, { market_hash_name: string; price_cents?: number }[]> = {
  730: [
    { market_hash_name: 'AK-47 | Redline (Field-Tested)', price_cents: 1337 },
    { market_hash_name: 'Kilowatt Case', price_cents: 5 },
  ],
  570: [{ market_hash_name: 'Treasure Key', price_cents: 249 }, { market_hash_name: 'Autograph: -' }],
  440: [{ market_hash_name: 'Mann Co. Supply Crate Key', price_cents: 213 }],
  252490: [],
};

const appIdOf = (url: string | URL | Request): number =>
  Number((url instanceof Request ? url.url : url.toString()).split('/').pop());

const pricesResponse = (appId: number): Response =>
  mockFetchResponse({
    appid: appId,
    currency: 'USD',
    generated_at: 1796926018,
    count: PRICES[appId].length,
    items: PRICES[appId].map(item => ({ ...item, volume: 10, updated_at: 1796898056 })),
  });

describe('ItemPricesService', () => {
  let repository: RepositoryMock;
  let service: ItemPricesService;
  let fetchMock: MockInstance<typeof fetch>;
  let errorLog: MockInstance;

  beforeEach(() => {
    repository = createRepositoryMock();
    repository.findBy.mockResolvedValue([]);
    service = new ItemPricesService(repository as never);
    fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(url => Promise.resolve(pricesResponse(appIdOf(url))));
    vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    errorLog = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  it('downloads the price list of every priced game', async () => {
    await service.syncPrices();

    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual(PRICED_APP_IDS.map(pricesUrl));
    expect(pricesUrl(570)).toBe('https://tastyrock.com/api/public/prices/570');
  });

  it('updates only items whose price changed', async () => {
    const changed = makeItem({ classId: '1', appId: 730, name: 'AK-47 | Redline (Field-Tested)', price: 12 });
    const unchanged = makeItem({ classId: '2', appId: 730, name: 'Kilowatt Case', price: 0.05 });
    const unknown = makeItem({ classId: '3', appId: 730, name: 'Unknown', price: 5 });
    const dota = makeItem({ classId: '4', appId: 570, name: 'Treasure Key', price: null });
    repository.findBy.mockResolvedValue([changed, unchanged, unknown, dota]);

    await expect(service.syncPrices()).resolves.toBe(2);

    expect(repository.findBy).toHaveBeenCalledWith({ appId: In([...PRICED_APP_IDS]) });
    expect(repository.upsert).toHaveBeenCalledWith(
      [
        { ...changed, price: 13.37 },
        { ...dota, price: 2.49 },
      ],
      ['classId'],
    );
  });

  it('serves cached USD prices per game', async () => {
    expect(service.priceFor(730, 'Kilowatt Case')).toBeUndefined();
    await service.syncPrices();

    expect(service.priceFor(730, 'Kilowatt Case')).toBe(0.05);
    expect(service.priceFor(570, 'Treasure Key')).toBe(2.49);
    expect(service.priceFor(440, 'Mann Co. Supply Crate Key')).toBe(2.13);
    expect(service.priceFor(570, 'Kilowatt Case')).toBeUndefined();
    expect(service.priceFor(570, 'Autograph: -')).toBeUndefined();
    expect(service.priceFor(753, 'Kilowatt Case')).toBeUndefined();
  });

  it('keeps the other games and the previous prices when one game fails', async () => {
    await service.syncPrices();
    repository.findBy.mockClear();

    fetchMock.mockImplementation(url =>
      Promise.resolve(
        appIdOf(url) === 570 ? mockFetchResponse('Too many requests', { status: 429 }) : pricesResponse(appIdOf(url)),
      ),
    );
    await service.syncPrices();

    expect(errorLog).toHaveBeenCalledWith(expect.stringContaining('app 570'));
    expect(service.priceFor(570, 'Treasure Key')).toBe(2.49);
    expect(repository.findBy).toHaveBeenCalledWith({ appId: In([730, 440, 252490]) });
  });

  it('keeps running when the price API fails', async () => {
    fetchMock.mockResolvedValue(mockFetchResponse('Bad gateway', { status: 502 }));
    await expect(service.syncPrices()).resolves.toBe(0);

    fetchMock.mockImplementation(() => Promise.resolve(mockFetchResponse({ currency: 'EUR', items: [] })));
    await expect(service.syncPrices()).resolves.toBe(0);

    expect(repository.findBy).not.toHaveBeenCalled();
    expect(repository.upsert).not.toHaveBeenCalled();
  });

  it('starts a sync on application bootstrap without blocking it', () => {
    const sync = vi.spyOn(service, 'syncPrices').mockResolvedValue(0);

    service.onApplicationBootstrap();

    expect(sync).toHaveBeenCalledTimes(1);
  });
});
