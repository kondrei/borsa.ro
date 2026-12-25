import { Column, Entity } from 'typeorm';
import { BaseEntity } from '../base.entity.js';

@Entity({ name: 'system_metadata' })
export class SystemMetadataEntity extends BaseEntity {
  @Column({ type: 'varchar', length: 120, unique: true })
  public key!: string;

  @Column({ type: 'jsonb' })
  public value!: Record<string, string | number | boolean | null | readonly string[]>;
}
