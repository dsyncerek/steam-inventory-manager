import { UnprocessableEntityException } from '@nestjs/common';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  BOT_ID,
  INVENTORY_ID,
  makeBot,
  makeInventory,
  makeInventoryItem,
  makeItem,
  OTHER_USER_ID,
  USER_ID,
} from '../../test/fixtures';
import { createHttpApp, ErrorBody, HttpTestContext } from '../../test/http-app';
import { InventoryDto } from './dto/inventory.dto';

describe('Inventories API', () => {
  let ctx: HttpTestContext;
  const auth = (token: string): [string, string] => ['Authorization', `Bearer ${token}`];
  const ownInventory = (): ReturnType<typeof makeInventory> =>
    makeInventory({
      bot: makeBot({ ownerSteamId: USER_ID }),
      items: [
        makeInventoryItem(makeItem({ classId: '1', price: 1 }), 3),
        makeInventoryItem(makeItem({ classId: '2', price: 7 })),
      ],
    });

  beforeEach(async () => {
    ctx = await createHttpApp();
  });

  afterEach(async () => {
    await ctx.app.close();
  });

  it('returns an inventory with items sorted by price', async () => {
    ctx.inventoryService.findOne.mockResolvedValue(ownInventory());

    const { body } = (await request(ctx.app.getHttpServer())
      .get(`/api/inventories/${INVENTORY_ID}`)
      .set(...auth(ctx.tokens.user))
      .expect(200)) as { body: InventoryDto };

    expect(body).toMatchObject({ id: INVENTORY_ID, count: 4, worth: 10 });
    expect(body.items.map(entry => entry.item.classId)).toEqual(['2', '1']);
  });

  it("does not let users read, refresh or delete other users' inventories", async () => {
    ctx.inventoryService.findOne.mockResolvedValue(makeInventory({ bot: makeBot({ ownerSteamId: OTHER_USER_ID }) }));
    const server = ctx.app.getHttpServer();

    await request(server)
      .get(`/api/inventories/${INVENTORY_ID}`)
      .set(...auth(ctx.tokens.user))
      .expect(403);
    await request(server)
      .put(`/api/inventories/${INVENTORY_ID}/refresh`)
      .set(...auth(ctx.tokens.user))
      .expect(403);
    await request(server)
      .delete(`/api/inventories/${INVENTORY_ID}`)
      .set(...auth(ctx.tokens.user))
      .expect(403);

    expect(ctx.inventoryService.refresh).not.toHaveBeenCalled();
    expect(ctx.inventoryService.remove).not.toHaveBeenCalled();
  });

  it("does not list other users' inventories", async () => {
    ctx.botService.findOne.mockResolvedValue(makeBot({ ownerSteamId: OTHER_USER_ID }));

    await request(ctx.app.getHttpServer())
      .get(`/api/inventories/of-user/${OTHER_USER_ID}`)
      .set(...auth(ctx.tokens.user))
      .expect(403);
    await request(ctx.app.getHttpServer())
      .get(`/api/inventories/of-bot/${BOT_ID}`)
      .set(...auth(ctx.tokens.user))
      .expect(403);

    expect(ctx.inventoryService.findByOwner).not.toHaveBeenCalled();
    expect(ctx.inventoryService.findByBot).not.toHaveBeenCalled();
  });

  it('lists own inventories by user and by bot', async () => {
    ctx.botService.findOne.mockResolvedValue(makeBot());
    ctx.inventoryService.findByOwner.mockResolvedValue([ownInventory()]);
    ctx.inventoryService.findByBot.mockResolvedValue([ownInventory()]);

    await request(ctx.app.getHttpServer())
      .get(`/api/inventories/of-user/${USER_ID}`)
      .set(...auth(ctx.tokens.user))
      .expect(200);
    await request(ctx.app.getHttpServer())
      .get(`/api/inventories/of-bot/${BOT_ID}`)
      .set(...auth(ctx.tokens.user))
      .expect(200);
  });

  describe('POST /api/inventories', () => {
    it('adds an inventory to an own bot', async () => {
      ctx.botService.findOne.mockResolvedValue(makeBot());
      ctx.inventoryService.create.mockResolvedValue(ownInventory());

      await request(ctx.app.getHttpServer())
        .post('/api/inventories')
        .set(...auth(ctx.tokens.user))
        .send({ botSteamId: BOT_ID, appId: 730, contextId: 2 })
        .expect(201);

      expect(ctx.inventoryService.create).toHaveBeenCalledWith({ botSteamId: BOT_ID, appId: 730, contextId: 2 });
    });

    it("rejects adding an inventory to another user's bot", async () => {
      ctx.botService.findOne.mockResolvedValue(makeBot({ ownerSteamId: OTHER_USER_ID }));

      await request(ctx.app.getHttpServer())
        .post('/api/inventories')
        .set(...auth(ctx.tokens.user))
        .send({ botSteamId: BOT_ID, appId: 730, contextId: 2 })
        .expect(403);

      expect(ctx.inventoryService.create).not.toHaveBeenCalled();
    });

    it('validates the body', async () => {
      const { body } = (await request(ctx.app.getHttpServer())
        .post('/api/inventories')
        .set(...auth(ctx.tokens.user))
        .send({ botSteamId: BOT_ID, appId: '730', contextId: -2 })
        .expect(400)) as { body: ErrorBody };

      expect(body.message).toEqual(
        expect.arrayContaining(['appId must be an integer number', 'contextId must be a positive number']),
      );
    });

    it('returns Steam errors to the client', async () => {
      ctx.botService.findOne.mockResolvedValue(makeBot());
      ctx.inventoryService.create.mockRejectedValue(
        new UnprocessableEntityException('Steam inventory is private or unavailable for this game'),
      );

      await request(ctx.app.getHttpServer())
        .post('/api/inventories')
        .set(...auth(ctx.tokens.user))
        .send({ botSteamId: BOT_ID, appId: 730, contextId: 2 })
        .expect(422)
        .expect({
          statusCode: 422,
          message: 'Steam inventory is private or unavailable for this game',
          error: 'Unprocessable Entity',
        });
    });
  });

  it('refreshes and deletes own inventories', async () => {
    const inventory = ownInventory();
    ctx.inventoryService.findOne.mockResolvedValue(inventory);
    ctx.inventoryService.refresh.mockResolvedValue(inventory);

    await request(ctx.app.getHttpServer())
      .put(`/api/inventories/${INVENTORY_ID}/refresh`)
      .set(...auth(ctx.tokens.user))
      .expect(200);
    await request(ctx.app.getHttpServer())
      .delete(`/api/inventories/${INVENTORY_ID}`)
      .set(...auth(ctx.tokens.user))
      .expect(204);

    expect(ctx.inventoryService.refresh).toHaveBeenCalledWith(inventory);
    expect(ctx.inventoryService.remove).toHaveBeenCalledWith(INVENTORY_ID);
  });

  it('rejects ids that are not UUIDs', async () => {
    await request(ctx.app.getHttpServer())
      .get('/api/inventories/42')
      .set(...auth(ctx.tokens.user))
      .expect(400);
  });

  it('hides unexpected errors behind a generic 500', async () => {
    ctx.inventoryService.findOne.mockRejectedValue(new Error('connection to 10.0.0.5 refused'));

    await request(ctx.app.getHttpServer())
      .get(`/api/inventories/${INVENTORY_ID}`)
      .set(...auth(ctx.tokens.user))
      .expect(500)
      .expect({ statusCode: 500, message: 'Internal Server Error' });
  });
});
