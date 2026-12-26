import type { ContentLocale } from '@borsa/shared';
import { Column, Entity, Index, JoinColumn, ManyToOne, type Relation } from 'typeorm';
import { BaseEntity } from '../../../core/database/base.entity.js';
import { EventEntity } from './event.entity.js';

@Entity({ name: 'event_translations' })
@Index('UQ_event_translations_event_locale', ['eventId', 'locale'], {
  unique: true,
  where: '"deleted_at" IS NULL',
})
@Index('IDX_event_translations_locale', ['locale'])
export class EventTranslationEntity extends BaseEntity {
  @Column({ name: 'event_id', type: 'integer' })
  public eventId!: number;

  @Column({ type: 'varchar', length: 8 })
  public locale!: ContentLocale;

  @Column({ type: 'varchar', length: 200 })
  public title!: string;

  @Column({ type: 'varchar', length: 600, nullable: true })
  public summary!: string | null;

  @Column({ type: 'text' })
  public description!: string;

  @Column({ name: 'venue_note', type: 'varchar', length: 300, nullable: true })
  public venueNote!: string | null;

  @ManyToOne(() => EventEntity, (event) => event.translations, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'event_id' })
  public event?: Relation<EventEntity>;
}
