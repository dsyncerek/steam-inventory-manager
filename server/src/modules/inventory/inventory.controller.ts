import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Put } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { SteamIdParam } from '../../common/steam-id.pipe';
import { assertCanAccess } from '../access-control/access-control';
import { PermissionsEnum } from '../access-control/permissions.enum';
import { Auth, CurrentUser } from '../auth/auth.decorators';
import { BotService } from '../bot/bot.service';
import { User } from '../user/entity/user.entity';
import { CreateInventoryDto } from './dto/create-inventory.dto';
import { InventoryDto, toInventoryDto } from './dto/inventory.dto';
import { Inventory } from './entity/inventory.entity';
import { InventoryService } from './inventory.service';

@Controller('inventories')
@ApiTags('Inventories')
export class InventoryController {
  constructor(
    private readonly inventoryService: InventoryService,
    private readonly botService: BotService,
  ) {}

  @Get('of-user/:steamId')
  @Auth(PermissionsEnum.InventoryGetAllByUserAny, PermissionsEnum.InventoryGetAllByUserOwn)
  async getUserInventories(@CurrentUser() user: User, @SteamIdParam() steamId: string): Promise<InventoryDto[]> {
    assertCanAccess(user, steamId, PermissionsEnum.InventoryGetAllByUserAny);
    const inventories = await this.inventoryService.findByOwner(steamId);
    return inventories.map(toInventoryDto);
  }

  @Get('of-bot/:steamId')
  @Auth(PermissionsEnum.InventoryGetAllByBotAny, PermissionsEnum.InventoryGetAllByBotOwn)
  async getBotInventories(@CurrentUser() user: User, @SteamIdParam() steamId: string): Promise<InventoryDto[]> {
    const bot = await this.botService.findOne(steamId);
    assertCanAccess(user, bot.ownerSteamId, PermissionsEnum.InventoryGetAllByBotAny);
    const inventories = await this.inventoryService.findByBot(steamId);
    return inventories.map(toInventoryDto);
  }

  @Get(':id')
  @Auth(PermissionsEnum.InventoryGetAny, PermissionsEnum.InventoryGetOwn)
  async getInventory(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string): Promise<InventoryDto> {
    const inventory = await this.findAccessible(user, id, PermissionsEnum.InventoryGetAny);
    return toInventoryDto(inventory);
  }

  @Post()
  @Auth(PermissionsEnum.InventoryCreateAny, PermissionsEnum.InventoryCreateOwn)
  async createInventory(@CurrentUser() user: User, @Body() body: CreateInventoryDto): Promise<InventoryDto> {
    const bot = await this.botService.findOne(body.botSteamId);
    assertCanAccess(user, bot.ownerSteamId, PermissionsEnum.InventoryCreateAny);
    return toInventoryDto(await this.inventoryService.create(body));
  }

  @Put(':id/refresh')
  @Auth(PermissionsEnum.InventoryRefreshAny, PermissionsEnum.InventoryRefreshOwn)
  async refreshInventory(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string): Promise<InventoryDto> {
    const inventory = await this.findAccessible(user, id, PermissionsEnum.InventoryRefreshAny);
    return toInventoryDto(await this.inventoryService.refresh(inventory));
  }

  @Delete(':id')
  @HttpCode(204)
  @Auth(PermissionsEnum.InventoryDeleteAny, PermissionsEnum.InventoryDeleteOwn)
  async deleteInventory(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.findAccessible(user, id, PermissionsEnum.InventoryDeleteAny);
    await this.inventoryService.remove(id);
  }

  private async findAccessible(user: User, id: string, anyPermission: PermissionsEnum): Promise<Inventory> {
    const inventory = await this.inventoryService.findOne(id);
    assertCanAccess(user, inventory.bot?.ownerSteamId ?? '', anyPermission);
    return inventory;
  }
}
