import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it } from 'vitest';
import { makeItem } from '../../test/fixtures';
import { createRepositoryMock, RepositoryMock } from '../../test/mocks';
import { ItemService } from './item.service';

describe('ItemService', () => {
  let repository: RepositoryMock;
  let service: ItemService;

  beforeEach(() => {
    repository = createRepositoryMock();
    service = new ItemService(repository as never);
  });

  it('lists and finds items', async () => {
    const item = makeItem();
    repository.find.mockResolvedValue([item]);
    repository.findOneBy.mockResolvedValueOnce(item).mockResolvedValueOnce(null);

    await expect(service.findAll()).resolves.toEqual([item]);
    await expect(service.findOne(item.classId)).resolves.toBe(item);
    await expect(service.findOne('missing')).rejects.toThrow(NotFoundException);
  });

  it('updates the price', async () => {
    repository.findOneBy.mockResolvedValue(makeItem());
    repository.save.mockImplementation((item: unknown) => Promise.resolve(item));

    await expect(service.update('1001', { price: 0.03 })).resolves.toMatchObject({ price: 0.03 });
  });

  it('removes an item or reports that it does not exist', async () => {
    repository.delete.mockResolvedValueOnce({ affected: 1 }).mockResolvedValueOnce({ affected: 0 });

    await expect(service.remove('1001')).resolves.toBeUndefined();
    await expect(service.remove('1001')).rejects.toThrow(NotFoundException);
  });
});
