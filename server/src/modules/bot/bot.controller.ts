import { Body, Controller, Delete, Get, HttpCode, Patch, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { SteamIdParam } from '../../common/steam-id.pipe';
import { assertCanAccess } from '../access-control/access-control';
import { PermissionsEnum } from '../access-control/permissions.enum';
import { Auth, CurrentUser } from '../auth/auth.decorators';
import { User } from '../user/entity/user.entity';
import { BotService } from './bot.service';
import { BotDto, toBotDto } from './dto/bot.dto';
import { CreateBotDto } from './dto/create-bot.dto';
import { UpdateBotDto } from './dto/update-bot.dto';
import { Bot } from './entity/bot.entity';

@Controller('bots')
@ApiTags('Bots')
export class BotController {
  constructor(private readonly botService: BotService) {}

  @Get()
  @Auth(PermissionsEnum.BotGetAll)
  async getAllBots(): Promise<BotDto[]> {
    const bots = await this.botService.findAll();
    return bots.map(toBotDto);
  }

  @Get('of-user/:steamId')
  @Auth(PermissionsEnum.BotGetAllByUserAny, PermissionsEnum.BotGetAllByUserOwn)
  async getUserBots(@CurrentUser() user: User, @SteamIdParam() steamId: string): Promise<BotDto[]> {
    assertCanAccess(user, steamId, PermissionsEnum.BotGetAllByUserAny);
    const bots = await this.botService.findByOwner(steamId);
    return bots.map(toBotDto);
  }

  @Get(':steamId')
  @Auth(PermissionsEnum.BotGetAny, PermissionsEnum.BotGetOwn)
  async getBot(@CurrentUser() user: User, @SteamIdParam() steamId: string): Promise<BotDto> {
    const bot = await this.findAccessible(user, steamId, PermissionsEnum.BotGetAny, true);
    return toBotDto(bot);
  }

  @Post()
  @Auth(PermissionsEnum.BotCreateAny, PermissionsEnum.BotCreateOwn)
  async createBot(@CurrentUser() user: User, @Body() body: CreateBotDto): Promise<BotDto> {
    const ownerSteamId = body.ownerSteamId ?? user.steamId;
    assertCanAccess(user, ownerSteamId, PermissionsEnum.BotCreateAny);
    return toBotDto(await this.botService.create({ ...body, ownerSteamId }));
  }

  @Patch(':steamId')
  @Auth(PermissionsEnum.BotUpdateAny, PermissionsEnum.BotUpdateOwn)
  async updateBot(
    @CurrentUser() user: User,
    @SteamIdParam() steamId: string,
    @Body() body: UpdateBotDto,
  ): Promise<BotDto> {
    const bot = await this.findAccessible(user, steamId, PermissionsEnum.BotUpdateAny);
    return toBotDto(await this.botService.update(bot, body));
  }

  @Delete(':steamId')
  @HttpCode(204)
  @Auth(PermissionsEnum.BotDeleteAny, PermissionsEnum.BotDeleteOwn)
  async deleteBot(@CurrentUser() user: User, @SteamIdParam() steamId: string): Promise<void> {
    await this.findAccessible(user, steamId, PermissionsEnum.BotDeleteAny);
    await this.botService.remove(steamId);
  }

  private async findAccessible(
    user: User,
    steamId: string,
    anyPermission: PermissionsEnum,
    withInventories = false,
  ): Promise<Bot> {
    const bot = await this.botService.findOne(steamId, { withInventories });
    assertCanAccess(user, bot.ownerSteamId, anyPermission);
    return bot;
  }
}
