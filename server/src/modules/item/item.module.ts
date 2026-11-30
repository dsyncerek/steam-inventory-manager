import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Item } from './entity/item.entity';
import { ItemPricesService } from './item-prices.service';
import { ItemController } from './item.controller';
import { ItemService } from './item.service';

@Module({
  imports: [TypeOrmModule.forFeature([Item])],
  providers: [ItemService, ItemPricesService],
  controllers: [ItemController],
  exports: [ItemPricesService],
})
export class ItemModule {}
