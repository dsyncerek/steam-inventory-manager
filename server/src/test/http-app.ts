import { INestApplication, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import type { App } from 'supertest/types';
import { vi, type Mock } from 'vitest';
import { configureApp } from '../app.setup';
import { HealthController } from '../health/health.controller';
import { RolesEnum } from '../modules/access-control/roles.enum';
import { AuthController } from '../modules/auth/auth.controller';
import { AuthGuard } from '../modules/auth/auth.guard';
import { AuthService } from '../modules/auth/auth.service';
import { SteamOpenIdService } from '../modules/auth/steam-openid.service';
import { BotController } from '../modules/bot/bot.controller';
import { BotService } from '../modules/bot/bot.service';
import { InventoryController } from '../modules/inventory/inventory.controller';
import { InventoryService } from '../modules/inventory/inventory.service';
import { ItemController } from '../modules/item/item.controller';
import { ItemService } from '../modules/item/item.service';
import { User } from '../modules/user/entity/user.entity';
import { UserController } from '../modules/user/user.controller';
import { UserService } from '../modules/user/user.service';
import { ADMIN_ID, makeUser, OTHER_USER_ID, USER_ID } from './fixtures';

type ServiceMock<T> = { [K in keyof T]: Mock };

export interface ErrorBody {
  statusCode: number;
  message: string | string[];
  error?: string;
}

export interface HttpTestContext {
  app: INestApplication<App>;
  tokens: { user: string; otherUser: string; admin: string };
  users: Map<string, User>;
  config: Record<string, unknown>;
  dataSource: { query: Mock };
  steamOpenId: ServiceMock<SteamOpenIdService>;
  userService: ServiceMock<UserService>;
  botService: ServiceMock<BotService>;
  inventoryService: ServiceMock<InventoryService>;
  itemService: ServiceMock<ItemService>;
}

function serviceMock<T>(methods: (keyof T)[]): ServiceMock<T> {
  return Object.fromEntries(methods.map(method => [method, vi.fn()])) as ServiceMock<T>;
}

export async function createHttpApp(): Promise<HttpTestContext> {
  const users = new Map<string, User>(
    [
      makeUser({ steamId: USER_ID }),
      makeUser({ steamId: OTHER_USER_ID }),
      makeUser({ steamId: ADMIN_ID, roles: [RolesEnum.Admin] }),
    ].map(user => [user.steamId, user]),
  );

  const config: Record<string, unknown> = { APP_URL: 'https://app.example.com', DEMO_MODE: true };
  const dataSource = { query: vi.fn() };
  const steamOpenId = serviceMock<SteamOpenIdService>(['buildLoginUrl', 'verify']);
  const userService = serviceMock<UserService>([
    'findAll',
    'findOne',
    'findOneOrNull',
    'findOrCreate',
    'update',
    'remove',
  ]);
  const botService = serviceMock<BotService>(['findAll', 'findByOwner', 'findOne', 'create', 'update', 'remove']);
  const inventoryService = serviceMock<InventoryService>([
    'findByOwner',
    'findByBot',
    'findOne',
    'create',
    'refresh',
    'remove',
  ]);
  const itemService = serviceMock<ItemService>(['findAll', 'findOne', 'update', 'remove']);

  userService.findOneOrNull.mockImplementation((steamId: string) => Promise.resolve(users.get(steamId) ?? null));
  userService.findOrCreate.mockImplementation((steamId: string) => {
    const user = users.get(steamId) ?? makeUser({ steamId });
    users.set(steamId, user);
    return Promise.resolve(user);
  });
  userService.findOne.mockImplementation((steamId: string) => {
    const user = users.get(steamId);
    return user ? Promise.resolve(user) : Promise.reject(new NotFoundException(`User ${steamId} not found`));
  });

  const moduleRef = await Test.createTestingModule({
    imports: [JwtModule.register({ secret: 'test-secret-'.repeat(4), signOptions: { expiresIn: 3600 } })],
    controllers: [AuthController, UserController, BotController, InventoryController, ItemController, HealthController],
    providers: [
      AuthService,
      { provide: APP_GUARD, useClass: AuthGuard },
      { provide: ConfigService, useValue: { get: (key: string) => config[key] } },
      { provide: getDataSourceToken(), useValue: dataSource },
      { provide: SteamOpenIdService, useValue: steamOpenId },
      { provide: UserService, useValue: userService },
      { provide: BotService, useValue: botService },
      { provide: InventoryService, useValue: inventoryService },
      { provide: ItemService, useValue: itemService },
    ],
  }).compile();

  const app = moduleRef.createNestApplication<INestApplication<App>>({ logger: false });
  configureApp(app);
  await app.init();

  const jwt = moduleRef.get(JwtService);
  const sign = (sub: string): Promise<string> => jwt.signAsync({ sub });

  return {
    app,
    users,
    config,
    dataSource,
    steamOpenId,
    userService,
    botService,
    inventoryService,
    itemService,
    tokens: { user: await sign(USER_ID), otherUser: await sign(OTHER_USER_ID), admin: await sign(ADMIN_ID) },
  };
}
