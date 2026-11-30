import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('drivers')
export class Driver {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 50, unique: true })
  login: string;

  @Column({ name: 'full_name', type: 'varchar', length: 100 })
  fullName: string;

  // Хеш пароля (bcrypt). В базе всегда хранится только хеш!
  @Column({ name: 'password_hash', type: 'varchar', length: 255 })
  passwordHash: string;

  @Column({ name: 'is_moderator', type: 'boolean', default: false })
  isModerator: boolean;
}
