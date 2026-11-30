import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UpdateUserDto } from './dto/update-user.dto';
import { User } from './entity/user.entity';

@Injectable()
export class UserService {
  constructor(@InjectRepository(User) private readonly userRepository: Repository<User>) {}

  async findAll(): Promise<User[]> {
    return await this.userRepository.find({ order: { createdAt: 'ASC' } });
  }

  async findOne(steamId: string): Promise<User> {
    const user = await this.findOneOrNull(steamId);

    if (!user) {
      throw new NotFoundException(`User ${steamId} not found`);
    }

    return user;
  }

  async findOneOrNull(steamId: string): Promise<User | null> {
    return await this.userRepository.findOneBy({ steamId });
  }

  async findOrCreate(steamId: string): Promise<User> {
    await this.userRepository.upsert({ steamId }, { conflictPaths: ['steamId'], skipUpdateIfNoValuesChanged: true });
    return await this.findOne(steamId);
  }

  async update(steamId: string, data: UpdateUserDto): Promise<User> {
    const user = await this.findOne(steamId);
    return await this.userRepository.save(this.userRepository.merge(user, data));
  }

  async remove(steamId: string): Promise<void> {
    const { affected } = await this.userRepository.delete({ steamId });

    if (!affected) {
      throw new NotFoundException(`User ${steamId} not found`);
    }
  }
}
