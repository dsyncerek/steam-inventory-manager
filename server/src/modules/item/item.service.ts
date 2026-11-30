import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UpdateItemDto } from './dto/update-item.dto';
import { Item } from './entity/item.entity';

@Injectable()
export class ItemService {
  constructor(@InjectRepository(Item) private readonly itemRepository: Repository<Item>) {}

  async findAll(): Promise<Item[]> {
    return await this.itemRepository.find({ order: { name: 'ASC' } });
  }

  async findOne(classId: string): Promise<Item> {
    const item = await this.itemRepository.findOneBy({ classId });

    if (!item) {
      throw new NotFoundException(`Item ${classId} not found`);
    }

    return item;
  }

  async update(classId: string, data: UpdateItemDto): Promise<Item> {
    const item = await this.findOne(classId);
    return await this.itemRepository.save(this.itemRepository.merge(item, data));
  }

  async remove(classId: string): Promise<void> {
    const { affected } = await this.itemRepository.delete({ classId });

    if (!affected) {
      throw new NotFoundException(`Item ${classId} not found`);
    }
  }
}
