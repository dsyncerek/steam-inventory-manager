import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsRelations, Repository } from 'typeorm';
import { CreateBotDto } from './dto/create-bot.dto';
import { UpdateBotDto } from './dto/update-bot.dto';
import { Bot } from './entity/bot.entity';

const WITH_INVENTORIES: FindOptionsRelations<Bot> = { inventories: { items: { item: true } } };

@Injectable()
export class BotService {
  constructor(@InjectRepository(Bot) private readonly botRepository: Repository<Bot>) {}

  async findAll(): Promise<Bot[]> {
    return await this.botRepository.find({ relations: WITH_INVENTORIES, order: { name: 'ASC' } });
  }

  async findByOwner(ownerSteamId: string): Promise<Bot[]> {
    return await this.botRepository.find({
      where: { ownerSteamId },
      relations: WITH_INVENTORIES,
      order: { name: 'ASC' },
    });
  }

  async findOne(steamId: string, { withInventories = false } = {}): Promise<Bot> {
    const bot = await this.botRepository.findOne({
      where: { steamId },
      relations: withInventories ? WITH_INVENTORIES : {},
    });

    if (!bot) {
      throw new NotFoundException(`Bot ${steamId} not found`);
    }

    return bot;
  }

  async create(data: CreateBotDto & { ownerSteamId: string }): Promise<Bot> {
    if (await this.botRepository.existsBy({ steamId: data.steamId })) {
      throw new ConflictException(`Bot ${data.steamId} is already registered`);
    }

    await this.botRepository.insert(data);
    return await this.findOne(data.steamId, { withInventories: true });
  }

  async update(bot: Bot, data: UpdateBotDto): Promise<Bot> {
    await this.botRepository.update({ steamId: bot.steamId }, data);
    return await this.findOne(bot.steamId, { withInventories: true });
  }

  async remove(steamId: string): Promise<void> {
    await this.botRepository.delete({ steamId });
  }
}
