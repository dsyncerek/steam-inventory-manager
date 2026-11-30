import { describe, expect, it } from 'vitest';
import { makeInventory, makeInventoryItem, makeItem } from '../../../test/fixtures';
import { toInventoryDto, toInventorySummary } from './inventory.dto';

describe('inventory DTO mapping', () => {
  const cheap = makeItem({ classId: '1', name: 'B cheap', price: 0.1 });
  const expensive = makeItem({ classId: '2', name: 'Expensive', price: 10.555 });
  const unpriced = makeItem({ classId: '3', name: 'Unpriced', price: null });
  const alsoCheap = makeItem({ classId: '4', name: 'A cheap', price: 0.1 });

  const inventory = makeInventory({
    items: [
      makeInventoryItem(cheap, 3),
      makeInventoryItem(unpriced, 2),
      makeInventoryItem(expensive, 1),
      makeInventoryItem(alsoCheap, 1),
    ],
  });

  it('counts items and computes the worth, treating unknown prices as zero', () => {
    expect(toInventorySummary(inventory)).toMatchObject({ count: 7, worth: 10.96 });
  });

  it('handles an inventory without loaded items', () => {
    expect(toInventorySummary(makeInventory({ items: undefined }))).toMatchObject({ count: 0, worth: 0 });
  });

  it('sorts items by price (unknown last) and then by name', () => {
    expect(toInventoryDto(inventory).items.map(({ item }) => item.name)).toEqual([
      'Expensive',
      'A cheap',
      'B cheap',
      'Unpriced',
    ]);
  });
});
