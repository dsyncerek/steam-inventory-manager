import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, type Relation, Unique } from 'typeorm';
import { Item } from '../../item/entity/item.entity';
import { Inventory } from './inventory.entity';

@Entity()
@Unique(['inventoryId', 'itemClassId'])
export class InventoryItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  quantity: number;

  @Column()
  inventoryId: string;

  @ManyToOne(() => Inventory, inventory => inventory.items, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'inventoryId' })
  inventory?: Relation<Inventory>;

  @Column()
  itemClassId: string;

  @ManyToOne(() => Item, { nullable: false, onDelete: 'CASCADE', cascade: ['insert', 'update'] })
  @JoinColumn({ name: 'itemClassId' })
  item: Relation<Item>;
}
