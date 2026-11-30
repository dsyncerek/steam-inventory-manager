import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BotModule } from '../bot/bot.module';
import { ItemModule } from '../item/item.module';
import { SteamModule } from '../steam/steam.module';
import { Inventory } from './entity/inventory.entity';
import { InventoryController } from './inventory.controller';
import { InventoryService } from './inventory.service';

@Module({
  imports: [TypeOrmModule.forFeature([Inventory]), BotModule, ItemModule, SteamModule],
  providers: [InventoryService],
  controllers: [InventoryController],
})
export class InventoryModule {}
