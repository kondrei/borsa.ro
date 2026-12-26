import { EVENT_STATUS, type EventCategory, type EventStatus } from '@borsa/shared';
import { Column, Entity, Index, OneToMany, type Relation, VersionColumn } from 'typeorm';
import { BaseEntity } from '../../../core/database/base.entity.js';
import { EventTranslationEntity } from './event-translation.entity.js';

@Entity({ name: 'events' })
@Index('UQ_events_slug', ['slug'], { unique: true, where: '"deleted_at" IS NULL' })
@Index('IDX_events_status_starts_at', ['status', 'startsAt'])
@Index('IDX_events_category', ['category'])
@Index('IDX_events_organizer_id', ['organizerId'])
@Index('IDX_events_place_id', ['placeId'])
@Index('IDX_events_starts_ends_at', ['startsAt', 'endsAt'])
export class EventEntity extends BaseEntity {
  @Column({ type: 'varchar', length: 160 })
  public slug!: string;

  @Column({ type: 'varchar', length: 32 })
  public category!: EventCategory;

  @Column({ type: 'varchar', length: 32, default: EVENT_STATUS.DRAFT })
  public status!: EventStatus;

  @Column({ name: 'organizer_id', type: 'integer' })
  public organizerId!: number;

  @Column({ name: 'place_id', type: 'integer', nullable: true })
  public placeId!: number | null;

  @Column({ name: 'cover_media_id', type: 'integer', nullable: true })
  public coverMediaId!: number | null;

  @Column({ name: 'starts_at', type: 'timestamptz' })
  public startsAt!: Date;

  @Column({ name: 'ends_at', type: 'timestamptz' })
  public endsAt!: Date;

  @Column({ name: 'is_all_day', type: 'boolean', default: false })
  public isAllDay!: boolean;

  @Column({ name: 'is_featured', type: 'boolean', default: false })
  public isFeatured!: boolean;

  @Column({ name: 'venue_name', type: 'varchar', length: 160, nullable: true })
  public venueName!: string | null;

  @Column({ name: 'venue_address', type: 'varchar', length: 255, nullable: true })
  public venueAddress!: string | null;

  @Column({ type: 'double precision', nullable: true })
  public latitude!: number | null;

  @Column({ type: 'double precision', nullable: true })
  public longitude!: number | null;

  @Column({ name: 'ticket_url', type: 'varchar', length: 500, nullable: true })
  public ticketUrl!: string | null;

  @Column({ name: 'published_at', type: 'timestamptz', nullable: true })
  public publishedAt!: Date | null;

  @Column({ name: 'cancelled_at', type: 'timestamptz', nullable: true })
  public cancelledAt!: Date | null;

  @Column({ name: 'archived_at', type: 'timestamptz', nullable: true })
  public archivedAt!: Date | null;

  @VersionColumn({ name: 'version', type: 'int', default: 1 })
  public version!: number;

  @OneToMany(() => EventTranslationEntity, (translation) => translation.event)
  public translations?: Relation<EventTranslationEntity[]>;
}
