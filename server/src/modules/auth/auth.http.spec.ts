import { UnauthorizedException } from '@nestjs/common';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ADMIN_ID, makeItem, makeUser, USER_ID } from '../../test/fixtures';
import { createHttpApp, HttpTestContext } from '../../test/http-app';
import { RolesEnum } from '../access-control/roles.enum';
import { User } from '../user/entity/user.entity';
import { TokenDto } from './dto/auth.dto';

describe('Auth, users, items and health API', () => {
  let ctx: HttpTestContext;
  const auth = (token: string): [string, string] => ['Authorization', `Bearer ${token}`];

  beforeEach(async () => {
    ctx = await createHttpApp();
  });

  afterEach(async () => {
    await ctx.app.close();
  });

  describe('auth', () => {
    it('exposes the available login options', async () => {
      await request(ctx.app.getHttpServer()).get('/api/auth/options').expect(200).expect({ demo: true });
    });

    it('redirects to Steam', async () => {
      ctx.steamOpenId.buildLoginUrl.mockReturnValue('https://steamcommunity.com/openid/login?x=1');

      await request(ctx.app.getHttpServer())
        .get('/api/auth/steam')
        .expect(302)
        .expect('Location', 'https://steamcommunity.com/openid/login?x=1');
    });

    it('redirects back to the client with the token in the URL fragment', async () => {
      ctx.steamOpenId.verify.mockResolvedValue(USER_ID);

      const { headers } = await request(ctx.app.getHttpServer())
        .get('/api/auth/steam/callback?openid.mode=id_res&returnUrl=https://evil.example.com')
        .expect(302);

      expect(headers.location).toMatch(/^https:\/\/app\.example\.com\/callback#token=[\w-]+\.[\w-]+\.[\w-]+$/);
    });

    it('redirects back with an error when Steam login fails', async () => {
      ctx.steamOpenId.verify.mockRejectedValue(new UnauthorizedException());

      await request(ctx.app.getHttpServer())
        .get('/api/auth/steam/callback?openid.mode=cancel')
        .expect(302)
        .expect('Location', 'https://app.example.com/callback#error=steam_login_failed');
    });

    it('issues demo tokens only in demo mode', async () => {
      const { body } = (await request(ctx.app.getHttpServer()).post('/api/auth/demo').expect(200)) as {
        body: TokenDto;
      };

      await request(ctx.app.getHttpServer())
        .get('/api/auth/profile')
        .set(...auth(body.token))
        .expect(200);

      ctx.config.DEMO_MODE = false;
      await request(ctx.app.getHttpServer()).post('/api/auth/demo').expect(404);
    });

    it('returns the profile of the current user', async () => {
      const { body } = (await request(ctx.app.getHttpServer())
        .get('/api/auth/profile')
        .set(...auth(ctx.tokens.user))
        .expect(200)) as { body: User };

      expect(body).toMatchObject({ steamId: USER_ID, roles: [RolesEnum.User] });
    });

    it('rejects tokens of deleted users', async () => {
      ctx.users.delete(USER_ID);

      await request(ctx.app.getHttpServer())
        .get('/api/auth/profile')
        .set(...auth(ctx.tokens.user))
        .expect(401)
        .expect({ statusCode: 401, message: 'User no longer exists', error: 'Unauthorized' });
    });
  });

  describe('users', () => {
    it('are managed by admins only', async () => {
      ctx.userService.findAll.mockResolvedValue([makeUser()]);
      ctx.userService.update.mockResolvedValue(makeUser({ roles: [RolesEnum.ItemsManager] }));
      const server = ctx.app.getHttpServer();

      await request(server)
        .get('/api/users')
        .set(...auth(ctx.tokens.user))
        .expect(403);
      await request(server)
        .get('/api/users')
        .set(...auth(ctx.tokens.admin))
        .expect(200);
      await request(server)
        .get(`/api/users/${ADMIN_ID}`)
        .set(...auth(ctx.tokens.admin))
        .expect(200);
      await request(server)
        .patch(`/api/users/${USER_ID}`)
        .set(...auth(ctx.tokens.admin))
        .send({ roles: [RolesEnum.ItemsManager] })
        .expect(200);
      await request(server)
        .delete(`/api/users/${USER_ID}`)
        .set(...auth(ctx.tokens.admin))
        .expect(204);

      expect(ctx.userService.update).toHaveBeenCalledWith(USER_ID, { roles: [RolesEnum.ItemsManager] });
      expect(ctx.userService.remove).toHaveBeenCalledWith(USER_ID);
    });

    it('validates roles', async () => {
      await request(ctx.app.getHttpServer())
        .patch(`/api/users/${USER_ID}`)
        .set(...auth(ctx.tokens.admin))
        .send({ roles: ['ROOT'] })
        .expect(400);
    });
  });

  describe('items', () => {
    it('can be read by users and changed by admins', async () => {
      const item = makeItem();
      ctx.itemService.findAll.mockResolvedValue([item]);
      ctx.itemService.findOne.mockResolvedValue(item);
      ctx.itemService.update.mockResolvedValue({ ...item, price: 0.03 });
      const server = ctx.app.getHttpServer();

      await request(server)
        .get('/api/items')
        .set(...auth(ctx.tokens.user))
        .expect(200);
      await request(server)
        .get(`/api/items/${item.classId}`)
        .set(...auth(ctx.tokens.user))
        .expect(200);
      await request(server)
        .patch(`/api/items/${item.classId}`)
        .set(...auth(ctx.tokens.user))
        .send({ price: 1 })
        .expect(403);
      await request(server)
        .patch(`/api/items/${item.classId}`)
        .set(...auth(ctx.tokens.admin))
        .send({ price: 0.03 })
        .expect(200);
      await request(server)
        .delete(`/api/items/${item.classId}`)
        .set(...auth(ctx.tokens.admin))
        .expect(204);
    });

    it('accepts decimal and null prices but not negative ones', async () => {
      ctx.itemService.update.mockResolvedValue(makeItem());
      const server = ctx.app.getHttpServer();

      await request(server)
        .patch('/api/items/1')
        .set(...auth(ctx.tokens.admin))
        .send({ price: null })
        .expect(200);
      await request(server)
        .patch('/api/items/1')
        .set(...auth(ctx.tokens.admin))
        .send({ price: -1 })
        .expect(400);
      await request(server)
        .patch('/api/items/1')
        .set(...auth(ctx.tokens.admin))
        .send({ price: '1' })
        .expect(400);
    });
  });

  describe('health', () => {
    it('reports the database status', async () => {
      ctx.dataSource.query.mockResolvedValueOnce([{ '?column?': 1 }]);
      await request(ctx.app.getHttpServer()).get('/api/health').expect(200).expect({ status: 'ok', database: 'up' });

      ctx.dataSource.query.mockRejectedValueOnce(new Error('ECONNREFUSED'));
      await request(ctx.app.getHttpServer())
        .get('/api/health')
        .expect(503)
        .expect({ status: 'error', database: 'down' });
    });
  });
});
