import { ApiHideProperty } from '@nestjs/swagger';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  type Relation,
  Unique,
} from 'typeorm';
import { Bot } from '../../bot/entity/bot.entity';
import { InventoryItem } from './inventory-item.entity';

@Entity()
@Unique(['botSteamId', 'appId', 'contextId'])
export class Inventory {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  appId: number;

  @Column()
  contextId: number;

  @Column()
  botSteamId: string;

  @Column({ type: 'timestamptz' })
  refreshedAt: Date;

  @ManyToOne(() => Bot, bot => bot.inventories, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'botSteamId' })
  @ApiHideProperty()
  bot?: Relation<Bot>;

  @OneToMany(() => InventoryItem, item => item.inventory, { cascade: true })
  @ApiHideProperty()
  items?: Relation<InventoryItem>[];
}
