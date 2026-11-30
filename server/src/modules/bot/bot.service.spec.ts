import { ConflictException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it } from 'vitest';
import { BOT_ID, makeBot, USER_ID } from '../../test/fixtures';
import { createRepositoryMock, RepositoryMock } from '../../test/mocks';
import { BotService } from './bot.service';

describe('BotService', () => {
  let repository: RepositoryMock;
  let service: BotService;

  beforeEach(() => {
    repository = createRepositoryMock();
    service = new BotService(repository as never);
  });

  it('lists all bots and bots of a user with inventories', async () => {
    repository.find.mockResolvedValue([makeBot()]);

    await service.findAll();
    await service.findByOwner(USER_ID);

    expect(repository.find).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ relations: expect.anything() as object }),
    );
    expect(repository.find).toHaveBeenNthCalledWith(2, expect.objectContaining({ where: { ownerSteamId: USER_ID } }));
  });

  it('loads inventories only when asked', async () => {
    repository.findOne.mockResolvedValue(makeBot());

    await service.findOne(BOT_ID);
    await service.findOne(BOT_ID, { withInventories: true });

    expect(repository.findOne).toHaveBeenNthCalledWith(1, { where: { steamId: BOT_ID }, relations: {} });
    expect(repository.findOne).toHaveBeenNthCalledWith(2, {
      where: { steamId: BOT_ID },
      relations: { inventories: { items: { item: true } } },
    });
  });

  it('throws NotFoundException for a missing bot', async () => {
    repository.findOne.mockResolvedValue(null);

    await expect(service.findOne(BOT_ID)).rejects.toThrow(NotFoundException);
  });

  it('creates a bot', async () => {
    const bot = makeBot();
    repository.existsBy.mockResolvedValue(false);
    repository.findOne.mockResolvedValue(bot);

    await expect(service.create({ steamId: BOT_ID, ownerSteamId: USER_ID })).resolves.toBe(bot);
    expect(repository.insert).toHaveBeenCalledWith({ steamId: BOT_ID, ownerSteamId: USER_ID });
  });

  it('rejects a bot that is already registered', async () => {
    repository.existsBy.mockResolvedValue(true);

    await expect(service.create({ steamId: BOT_ID, ownerSteamId: USER_ID })).rejects.toThrow(ConflictException);
    expect(repository.insert).not.toHaveBeenCalled();
  });

  it('updates and removes a bot', async () => {
    const bot = makeBot();
    repository.findOne.mockResolvedValue(bot);

    await service.update(bot, { name: 'Renamed' });
    await service.remove(BOT_ID);

    expect(repository.update).toHaveBeenCalledWith({ steamId: BOT_ID }, { name: 'Renamed' });
    expect(repository.delete).toHaveBeenCalledWith({ steamId: BOT_ID });
  });
});
