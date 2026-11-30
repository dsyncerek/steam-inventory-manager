import {
  BadGatewayException,
  NotFoundException,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { mockFetchResponse } from '../../test/mocks';
import { SteamApiService } from './steam-api.service';

const STEAM_ID = '76561198000000101';

describe('SteamApiService', () => {
  const service = new SteamApiService();
  let fetchMock: MockInstance<typeof fetch>;

  beforeEach(() => {
    fetchMock = vi.spyOn(globalThis, 'fetch');
  });

  it('follows pagination and aggregates all pages', async () => {
    fetchMock
      .mockResolvedValueOnce(
        mockFetchResponse({
          assets: [{ classid: '1', amount: '1' }],
          descriptions: [{ classid: '1', market_hash_name: 'Case', icon_url: 'a' }],
          more_items: 1,
          last_assetid: '555',
        }),
      )
      .mockResolvedValueOnce(
        mockFetchResponse({
          assets: [
            { classid: '1', amount: '2' },
            { classid: '2', amount: '1' },
          ],
          descriptions: [{ classid: '2', market_hash_name: 'Key', icon_url: 'b' }],
        }),
      );

    const items = await service.getInventory(STEAM_ID, 730, 2);

    expect(items).toEqual([
      { classId: '1', name: 'Case', icon: 'a', color: null, quantity: 3 },
      { classId: '2', name: 'Key', icon: 'b', color: null, quantity: 1 },
    ]);

    const [firstUrl, secondUrl] = fetchMock.mock.calls.map(([url]) => (url as URL).href);
    expect(firstUrl).toBe(`https://steamcommunity.com/inventory/${STEAM_ID}/730/2?l=english&count=2000`);
    expect(secondUrl).toContain('start_assetid=555');
  });

  it('handles an empty inventory without assets', async () => {
    fetchMock.mockResolvedValueOnce(mockFetchResponse({ total_inventory_count: 0, success: 1 }));

    await expect(service.getInventory(STEAM_ID, 730, 2)).resolves.toEqual([]);
  });

  it.each([
    [401, UnprocessableEntityException],
    [403, UnprocessableEntityException],
    [404, NotFoundException],
    [429, ServiceUnavailableException],
    [500, BadGatewayException],
  ])('maps Steam status %i to %s', async (status, exception) => {
    fetchMock.mockResolvedValueOnce(mockFetchResponse('null', { status }));

    await expect(service.getInventory(STEAM_ID, 730, 2)).rejects.toThrow(exception);
  });

  it('reports network errors and unexpected payloads as bad gateway', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('fetch failed'));
    await expect(service.getInventory(STEAM_ID, 730, 2)).rejects.toThrow(BadGatewayException);

    fetchMock.mockResolvedValueOnce(mockFetchResponse('<html>'));
    await expect(service.getInventory(STEAM_ID, 730, 2)).rejects.toThrow(BadGatewayException);
  });
});
