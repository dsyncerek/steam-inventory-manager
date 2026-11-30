import { NotFoundException } from '@nestjs/common';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  BOT_ID,
  makeBot,
  makeInventory,
  makeInventoryItem,
  makeItem,
  OTHER_USER_ID,
  USER_ID,
} from '../../test/fixtures';
import { createHttpApp, ErrorBody, HttpTestContext } from '../../test/http-app';
import { BotDto } from './dto/bot.dto';

describe('Bots API', () => {
  let ctx: HttpTestContext;
  const auth = (token: string): [string, string] => ['Authorization', `Bearer ${token}`];

  beforeEach(async () => {
    ctx = await createHttpApp();
  });

  afterEach(async () => {
    await ctx.app.close();
  });

  it('requires authentication', async () => {
    await request(ctx.app.getHttpServer())
      .get(`/api/bots/of-user/${USER_ID}`)
      .expect(401)
      .expect({ statusCode: 401, message: 'Missing bearer token', error: 'Unauthorized' });
  });

  it('returns bots of the current user with inventory summaries', async () => {
    const inventory = makeInventory({ items: [makeInventoryItem(makeItem({ price: 2.5 }), 2)] });
    ctx.botService.findByOwner.mockResolvedValue([makeBot({ inventories: [inventory] })]);

    const { body } = (await request(ctx.app.getHttpServer())
      .get(`/api/bots/of-user/${USER_ID}`)
      .set(...auth(ctx.tokens.user))
      .expect(200)) as { body: BotDto[] };

    expect(body).toEqual([
      expect.objectContaining({
        steamId: BOT_ID,
        ownerSteamId: USER_ID,
        inventories: [expect.objectContaining({ id: inventory.id, count: 2, worth: 5 })],
      }),
    ]);
    expect(body[0]?.inventories[0]).not.toHaveProperty('items');
    expect(ctx.botService.findByOwner).toHaveBeenCalledWith(USER_ID);
  });

  it('returns own bot with inventories sorted by game and context', async () => {
    ctx.botService.findOne.mockResolvedValue(
      makeBot({
        inventories: [
          makeInventory({ id: 'b', appId: 730, contextId: 2 }),
          makeInventory({ id: 'a', appId: 440, contextId: 2 }),
        ],
      }),
    );

    const { body } = (await request(ctx.app.getHttpServer())
      .get(`/api/bots/${BOT_ID}`)
      .set(...auth(ctx.tokens.user))
      .expect(200)) as { body: BotDto };

    expect(body.inventories.map(inventory => inventory.id)).toEqual(['a', 'b']);
    expect(ctx.botService.findOne).toHaveBeenCalledWith(BOT_ID, { withInventories: true });
  });

  it("does not expose other users' bots", async () => {
    await request(ctx.app.getHttpServer())
      .get(`/api/bots/of-user/${OTHER_USER_ID}`)
      .set(...auth(ctx.tokens.user))
      .expect(403);

    ctx.botService.findOne.mockResolvedValue(makeBot({ ownerSteamId: OTHER_USER_ID }));

    await request(ctx.app.getHttpServer())
      .get(`/api/bots/${BOT_ID}`)
      .set(...auth(ctx.tokens.user))
      .expect(403);
    await request(ctx.app.getHttpServer())
      .patch(`/api/bots/${BOT_ID}`)
      .set(...auth(ctx.tokens.user))
      .send({ name: 'Mine now' })
      .expect(403);
    await request(ctx.app.getHttpServer())
      .delete(`/api/bots/${BOT_ID}`)
      .set(...auth(ctx.tokens.user))
      .expect(403);

    expect(ctx.botService.findByOwner).not.toHaveBeenCalled();
    expect(ctx.botService.update).not.toHaveBeenCalled();
    expect(ctx.botService.remove).not.toHaveBeenCalled();
  });

  it("lets admins manage other users' bots", async () => {
    ctx.botService.findAll.mockResolvedValue([makeBot()]);
    ctx.botService.findOne.mockResolvedValue(makeBot({ ownerSteamId: OTHER_USER_ID }));

    await request(ctx.app.getHttpServer())
      .get('/api/bots')
      .set(...auth(ctx.tokens.admin))
      .expect(200);
    await request(ctx.app.getHttpServer())
      .delete(`/api/bots/${BOT_ID}`)
      .set(...auth(ctx.tokens.admin))
      .expect(204);

    expect(ctx.botService.remove).toHaveBeenCalledWith(BOT_ID);
  });

  it('lists all bots only for admins', async () => {
    await request(ctx.app.getHttpServer())
      .get('/api/bots')
      .set(...auth(ctx.tokens.user))
      .expect(403)
      .expect({ statusCode: 403, message: 'Insufficient permissions', error: 'Forbidden' });
  });

  describe('POST /api/bots', () => {
    it('creates a bot owned by the current user', async () => {
      ctx.botService.create.mockResolvedValue(makeBot());

      await request(ctx.app.getHttpServer())
        .post('/api/bots')
        .set(...auth(ctx.tokens.user))
        .send({ steamId: BOT_ID, name: 'Storage', is2FA: true })
        .expect(201);

      expect(ctx.botService.create).toHaveBeenCalledWith({
        steamId: BOT_ID,
        name: 'Storage',
        is2FA: true,
        ownerSteamId: USER_ID,
      });
    });

    it('does not let users create bots for someone else', async () => {
      await request(ctx.app.getHttpServer())
        .post('/api/bots')
        .set(...auth(ctx.tokens.user))
        .send({ steamId: BOT_ID, ownerSteamId: OTHER_USER_ID })
        .expect(403);

      expect(ctx.botService.create).not.toHaveBeenCalled();
    });

    it('validates the body and rejects unknown properties', async () => {
      const { body } = (await request(ctx.app.getHttpServer())
        .post('/api/bots')
        .set(...auth(ctx.tokens.user))
        .send({ steamId: '123', tradeLink: 'https://evil.example.com', is2FA: 'yes', role: 'ADMIN' })
        .expect(400)) as { body: ErrorBody };

      expect(body.message).toEqual(
        expect.arrayContaining([
          'property role should not exist',
          'steamId must be a 17-digit SteamID64',
          'tradeLink must be a Steam trade offer URL',
          'is2FA must be a boolean value',
        ]),
      );
    });

    it('accepts an empty trade link', async () => {
      ctx.botService.create.mockResolvedValue(makeBot());

      await request(ctx.app.getHttpServer())
        .post('/api/bots')
        .set(...auth(ctx.tokens.user))
        .send({ steamId: BOT_ID, tradeLink: '' })
        .expect(201);
    });
  });

  it('updates own bot without allowing the owner to change', async () => {
    const bot = makeBot();
    ctx.botService.findOne.mockResolvedValue(bot);
    ctx.botService.update.mockResolvedValue(bot);

    await request(ctx.app.getHttpServer())
      .patch(`/api/bots/${BOT_ID}`)
      .set(...auth(ctx.tokens.user))
      .send({ ownerSteamId: OTHER_USER_ID })
      .expect(400);

    await request(ctx.app.getHttpServer())
      .patch(`/api/bots/${BOT_ID}`)
      .set(...auth(ctx.tokens.user))
      .send({ name: 'Renamed', isOnline: false })
      .expect(200);

    expect(ctx.botService.update).toHaveBeenCalledWith(bot, { name: 'Renamed', isOnline: false });
  });

  it('validates the SteamID path parameter', async () => {
    await request(ctx.app.getHttpServer())
      .get('/api/bots/not-a-steam-id')
      .set(...auth(ctx.tokens.user))
      .expect(400);
  });

  it('passes not found errors through', async () => {
    ctx.botService.findOne.mockRejectedValue(new NotFoundException(`Bot ${BOT_ID} not found`));

    await request(ctx.app.getHttpServer())
      .get(`/api/bots/${BOT_ID}`)
      .set(...auth(ctx.tokens.user))
      .expect(404)
      .expect({ statusCode: 404, message: `Bot ${BOT_ID} not found`, error: 'Not Found' });
  });
});
