import { Body, Controller, Delete, Get, HttpCode, Param, Patch } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PermissionsEnum } from '../access-control/permissions.enum';
import { Auth } from '../auth/auth.decorators';
import { UpdateItemDto } from './dto/update-item.dto';
import { Item } from './entity/item.entity';
import { ItemService } from './item.service';

@Controller('items')
@ApiTags('Items')
export class ItemController {
  constructor(private readonly itemService: ItemService) {}

  @Get()
  @Auth(PermissionsEnum.ItemGetAll)
  async getAllItems(): Promise<Item[]> {
    return await this.itemService.findAll();
  }

  @Get(':classId')
  @Auth(PermissionsEnum.ItemGetAny)
  async getItem(@Param('classId') classId: string): Promise<Item> {
    return await this.itemService.findOne(classId);
  }

  @Patch(':classId')
  @Auth(PermissionsEnum.ItemUpdateAny)
  async updateItem(@Param('classId') classId: string, @Body() body: UpdateItemDto): Promise<Item> {
    return await this.itemService.update(classId, body);
  }

  @Delete(':classId')
  @HttpCode(204)
  @Auth(PermissionsEnum.ItemDeleteAny)
  async deleteItem(@Param('classId') classId: string): Promise<void> {
    await this.itemService.remove(classId);
  }
}
