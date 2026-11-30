import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity()
export class Item {
  @PrimaryColumn()
  classId: string;

  @Column()
  name: string;

  @Column()
  appId: number;

  @Column()
  icon: string;

  @Column({ type: 'varchar', length: 6, nullable: true })
  color: string | null;

  @Column({ type: 'double precision', nullable: true })
  price: number | null;
}
