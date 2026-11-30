import { describe, expect, it } from 'vitest';
import { aggregateInventory, SteamInventoryPage } from './steam-inventory';

type SteamDescription = NonNullable<SteamInventoryPage['descriptions']>[number];

const description = (classid: string, overrides = {}): SteamDescription => ({
  classid,
  market_hash_name: `Item ${classid}`,
  icon_url: `small-${classid}`,
  ...overrides,
});

describe('aggregateInventory', () => {
  it('sums quantities of assets with the same class id', () => {
    const items = aggregateInventory(
      [
        { classid: '1', amount: 1 },
        { classid: '1', amount: 3 },
        { classid: '2', amount: 1 },
      ],
      [description('1'), description('2')],
    );

    expect(items).toEqual([
      { classId: '1', name: 'Item 1', icon: 'small-1', color: null, quantity: 4 },
      { classId: '2', name: 'Item 2', icon: 'small-2', color: null, quantity: 1 },
    ]);
  });

  it('prefers the large icon and reads the rarity color', () => {
    const [item] = aggregateInventory(
      [{ classid: '1', amount: 1 }],
      [
        description('1', {
          icon_url_large: 'large-1',
          tags: [{ category: 'Type' }, { category: 'Rarity', color: 'D32CE6' }],
        }),
      ],
    );

    expect(item).toMatchObject({ icon: 'large-1', color: 'd32ce6' });
  });

  it('skips assets without a description', () => {
    expect(aggregateInventory([{ classid: '404', amount: 1 }], [])).toEqual([]);
  });
});
