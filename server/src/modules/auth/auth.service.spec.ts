import { NotFoundException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeUser, USER_ID } from '../../test/fixtures';
import { DEMO_USER_STEAM_ID } from '../demo/demo.constants';
import { AuthService } from './auth.service';

const config: Record<string, unknown> = {
  APP_URL: 'https://app.example.com',
  DEMO_MODE: true,
};

describe('AuthService', () => {
  const jwtService = new JwtService({ secret: 'x'.repeat(32), signOptions: { expiresIn: 60 } });
  let userService: { findOrCreate: ReturnType<typeof vi.fn>; findOneOrNull: ReturnType<typeof vi.fn> };
  let steamOpenId: { buildLoginUrl: ReturnType<typeof vi.fn>; verify: ReturnType<typeof vi.fn> };
  let service: AuthService;

  beforeEach(() => {
    config.DEMO_MODE = true;
    userService = {
      findOrCreate: vi.fn((steamId: string) => Promise.resolve(makeUser({ steamId }))),
      findOneOrNull: vi.fn((steamId: string) => Promise.resolve(makeUser({ steamId }))),
    };
    steamOpenId = { buildLoginUrl: vi.fn(() => 'https://steam/login'), verify: vi.fn(() => Promise.resolve(USER_ID)) };
    service = new AuthService(
      userService as never,
      jwtService,
      steamOpenId as never,
      {
        get: (key: string) => config[key],
      } as never,
    );
  });

  it('builds Steam and client URLs from APP_URL', () => {
    expect(service.steamLoginUrl).toBe('https://steam/login');
    expect(steamOpenId.buildLoginUrl).toHaveBeenCalledWith(
      'https://app.example.com/api/auth/steam/callback',
      'https://app.example.com',
    );
    expect(service.clientRedirectUrl({ token: 'abc' })).toBe('https://app.example.com/callback#token=abc');
  });

  it('logs in with Steam and issues a token for the verified SteamID', async () => {
    const token = await service.loginWithSteam({ 'openid.mode': 'id_res' });

    expect(steamOpenId.verify).toHaveBeenCalledWith(
      { 'openid.mode': 'id_res' },
      'https://app.example.com/api/auth/steam/callback',
    );
    expect(userService.findOrCreate).toHaveBeenCalledWith(USER_ID);
    await expect(jwtService.verifyAsync(token)).resolves.toMatchObject({ sub: USER_ID });
  });

  it('logs in as the demo user only in demo mode', async () => {
    const token = await service.loginAsDemo();
    await expect(jwtService.verifyAsync(token)).resolves.toMatchObject({ sub: DEMO_USER_STEAM_ID });

    config.DEMO_MODE = false;
    await expect(service.loginAsDemo()).rejects.toThrow(NotFoundException);
  });

  describe('authenticate', () => {
    it('returns the user of a valid token', async () => {
      const token = await jwtService.signAsync({ sub: USER_ID });

      await expect(service.authenticate(`Bearer ${token}`)).resolves.toMatchObject({ steamId: USER_ID });
    });

    it.each([undefined, '', 'Basic abc', 'Bearer', 'Bearer not-a-jwt'])('rejects %j', async header => {
      await expect(service.authenticate(header)).rejects.toThrow(UnauthorizedException);
    });

    it('rejects tokens signed with another secret', async () => {
      const token = await new JwtService({ secret: 'y'.repeat(32) }).signAsync({ sub: USER_ID });

      await expect(service.authenticate(`Bearer ${token}`)).rejects.toThrow(UnauthorizedException);
    });

    it('rejects tokens of deleted users instead of recreating them', async () => {
      const token = await jwtService.signAsync({ sub: USER_ID });
      userService.findOneOrNull.mockResolvedValue(null);

      await expect(service.authenticate(`Bearer ${token}`)).rejects.toThrow('User no longer exists');
      expect(userService.findOrCreate).not.toHaveBeenCalled();
    });
  });
});
