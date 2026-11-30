import { Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Env } from '../../config/env';
import { DEMO_USER_STEAM_ID } from '../demo/demo.constants';
import { User } from '../user/entity/user.entity';
import { UserService } from '../user/user.service';
import { SteamOpenIdService } from './steam-openid.service';

interface JwtPayload {
  sub: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly userService: UserService,
    private readonly jwtService: JwtService,
    private readonly steamOpenId: SteamOpenIdService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  get isDemoEnabled(): boolean {
    return this.config.get('DEMO_MODE', { infer: true });
  }

  get callbackUrl(): string {
    return `${this.appUrl}/api/auth/steam/callback`;
  }

  get steamLoginUrl(): string {
    return this.steamOpenId.buildLoginUrl(this.callbackUrl, this.appUrl);
  }

  clientRedirectUrl(fragment: Record<string, string>): string {
    return `${this.appUrl}/callback#${new URLSearchParams(fragment).toString()}`;
  }

  async loginWithSteam(query: Record<string, unknown>): Promise<string> {
    const steamId = await this.steamOpenId.verify(query, this.callbackUrl);
    const user = await this.userService.findOrCreate(steamId);
    return await this.issueToken(user);
  }

  async loginAsDemo(): Promise<string> {
    if (!this.isDemoEnabled) {
      throw new NotFoundException('Demo mode is disabled');
    }

    const user = await this.userService.findOrCreate(DEMO_USER_STEAM_ID);
    return await this.issueToken(user);
  }

  async authenticate(authorization: string | undefined): Promise<User> {
    const [scheme, token] = authorization?.split(' ') ?? [];

    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedException('Missing bearer token');
    }

    let payload: JwtPayload;

    try {
      payload = await this.jwtService.verifyAsync<JwtPayload>(token);
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }

    const user = await this.userService.findOneOrNull(payload.sub);

    if (!user) {
      throw new UnauthorizedException('User no longer exists');
    }

    return user;
  }

  private async issueToken(user: User): Promise<string> {
    const payload: JwtPayload = { sub: user.steamId };
    return await this.jwtService.signAsync(payload);
  }

  private get appUrl(): string {
    return this.config.get('APP_URL', { infer: true });
  }
}
