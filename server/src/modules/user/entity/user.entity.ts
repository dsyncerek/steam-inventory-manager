import { ApiHideProperty } from '@nestjs/swagger';
import { Column, CreateDateColumn, Entity, OneToMany, PrimaryColumn, type Relation } from 'typeorm';
import { RolesEnum } from '../../access-control/roles.enum';
import { Bot } from '../../bot/entity/bot.entity';

@Entity()
export class User {
  @PrimaryColumn()
  steamId: string;

  @Column({ type: 'enum', enum: RolesEnum, array: true, default: [RolesEnum.User] })
  roles: RolesEnum[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @OneToMany(() => Bot, bot => bot.owner)
  @ApiHideProperty()
  bots?: Relation<Bot>[];
}
