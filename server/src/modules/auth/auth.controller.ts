import { Controller, Get, HttpCode, Logger, Post, Query, Redirect } from '@nestjs/common';
import { ApiFoundResponse, ApiTags } from '@nestjs/swagger';
import { User } from '../user/entity/user.entity';
import { Auth, CurrentUser } from './auth.decorators';
import { AuthService } from './auth.service';
import { AuthOptionsDto, TokenDto } from './dto/auth.dto';

@Controller('auth')
@ApiTags('Auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(private readonly authService: AuthService) {}

  @Get('options')
  getOptions(): AuthOptionsDto {
    return { demo: this.authService.isDemoEnabled };
  }

  @Get('steam')
  @Redirect()
  @ApiFoundResponse({ description: 'Redirects to the Steam sign-in page' })
  loginWithSteam(): { url: string } {
    return { url: this.authService.steamLoginUrl };
  }

  @Get('steam/callback')
  @Redirect()
  @ApiFoundResponse({ description: 'Redirects to the client with a token (or an error) in the URL fragment' })
  async steamCallback(@Query() query: Record<string, unknown>): Promise<{ url: string }> {
    try {
      const token = await this.authService.loginWithSteam(query);
      return { url: this.authService.clientRedirectUrl({ token }) };
    } catch (error) {
      this.logger.warn(`Steam login failed: ${error instanceof Error ? error.message : String(error)}`);
      return { url: this.authService.clientRedirectUrl({ error: 'steam_login_failed' }) };
    }
  }

  @Post('demo')
  @HttpCode(200)
  async loginAsDemo(): Promise<TokenDto> {
    return { token: await this.authService.loginAsDemo() };
  }

  @Get('profile')
  @Auth()
  getProfile(@CurrentUser() user: User): User {
    return user;
  }
}
