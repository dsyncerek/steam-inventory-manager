import { ApiHideProperty } from '@nestjs/swagger';
import { Column, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryColumn, type Relation } from 'typeorm';
import { Inventory } from '../../inventory/entity/inventory.entity';
import { User } from '../../user/entity/user.entity';

@Entity()
export class Bot {
  @PrimaryColumn()
  steamId: string;

  @Column({ default: '' })
  name: string;

  @Column({ default: '' })
  login: string;

  @Column({ default: '' })
  tradeLink: string;

  @Column({ default: false })
  is2FA: boolean;

  @Column({ default: false })
  isOnline: boolean;

  @Column()
  ownerSteamId: string;

  @ManyToOne(() => User, user => user.bots, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'ownerSteamId' })
  @ApiHideProperty()
  owner?: Relation<User>;

  @OneToMany(() => Inventory, inventory => inventory.bot)
  @ApiHideProperty()
  inventories?: Relation<Inventory>[];
}
