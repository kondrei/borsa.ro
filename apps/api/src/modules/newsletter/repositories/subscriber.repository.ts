import type { NewsletterTopic } from '@borsa/shared';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { EntityManager, Repository } from 'typeorm';
import { NewsletterPreferenceEntity } from '../entities/newsletter-preference.entity.js';
import { SubscriberEntity } from '../entities/subscriber.entity.js';
import type { ListSubscribersQuery } from '../newsletter.dto.js';

@Injectable()
export class SubscriberRepository {
  public constructor(
    @InjectRepository(SubscriberEntity)
    private readonly subscriberRepo: Repository<SubscriberEntity>,
    @InjectRepository(NewsletterPreferenceEntity)
    private readonly preferenceRepo: Repository<NewsletterPreferenceEntity>,
  ) {}

  private getSubscriberRepo(manager?: EntityManager): Repository<SubscriberEntity> {
    return manager ? manager.getRepository(SubscriberEntity) : this.subscriberRepo;
  }

  private getPreferenceRepo(manager?: EntityManager): Repository<NewsletterPreferenceEntity> {
    return manager ? manager.getRepository(NewsletterPreferenceEntity) : this.preferenceRepo;
  }

  public findByEmail(email: string, manager?: EntityManager): Promise<SubscriberEntity | null> {
    return this.getSubscriberRepo(manager).findOne({
      where: { email },
      relations: { preferences: true },
    });
  }

  public findByConfirmTokenHash(
    confirmTokenHash: string,
    manager?: EntityManager,
  ): Promise<SubscriberEntity | null> {
    return this.getSubscriberRepo(manager).findOne({
      where: { confirmTokenHash },
      relations: { preferences: true },
    });
  }

  public findByUnsubscribeTokenHash(
    unsubscribeTokenHash: string,
    manager?: EntityManager,
  ): Promise<SubscriberEntity | null> {
    return this.getSubscriberRepo(manager).findOne({
      where: { unsubscribeTokenHash },
      relations: { preferences: true },
    });
  }

  public findById(id: number, manager?: EntityManager): Promise<SubscriberEntity | null> {
    return this.getSubscriberRepo(manager).findOne({
      where: { id },
      relations: { preferences: true },
    });
  }

  public saveSubscriber(
    subscriber: SubscriberEntity,
    manager?: EntityManager,
  ): Promise<SubscriberEntity> {
    return this.getSubscriberRepo(manager).save(subscriber);
  }

  public createSubscriber(
    data: Partial<SubscriberEntity>,
    manager?: EntityManager,
  ): SubscriberEntity {
    return this.getSubscriberRepo(manager).create(data);
  }

  public async confirmPendingAtomically(
    id: number,
    confirmTokenHash: string,
    confirmedAt: Date,
    manager?: EntityManager,
  ): Promise<boolean> {
    const result = await this.getSubscriberRepo(manager)
      .createQueryBuilder()
      .update(SubscriberEntity)
      .set({
        status: 'confirmed',
        confirmedAt,
        confirmTokenHash: null,
        confirmTokenExpiresAt: null,
      })
      .where('id = :id', { id })
      .andWhere('confirm_token_hash = :confirmTokenHash', { confirmTokenHash })
      .andWhere('status = :pendingStatus', { pendingStatus: 'pending_confirmation' })
      .execute();

    return (result.affected ?? 0) === 1;
  }

  public async upsertPreferences(
    subscriberId: number,
    preferences: readonly { readonly topic: NewsletterTopic; readonly enabled: boolean }[],
    manager?: EntityManager,
  ): Promise<NewsletterPreferenceEntity[]> {
    const repo = this.getPreferenceRepo(manager);
    const existing = await repo.findBy({ subscriberId });
    const byTopic = new Map(existing.map((item) => [item.topic, item]));
    const toSave: NewsletterPreferenceEntity[] = [];

    for (const pref of preferences) {
      const current = byTopic.get(pref.topic);
      if (current) {
        current.enabled = pref.enabled;
        toSave.push(current);
      } else {
        toSave.push(
          repo.create({
            subscriberId,
            topic: pref.topic,
            enabled: pref.enabled,
          }),
        );
      }
    }

    return repo.save(toSave);
  }

  public async findPaginated(
    query: ListSubscribersQuery,
  ): Promise<{ readonly items: readonly SubscriberEntity[]; readonly total: number }> {
    const qb = this.subscriberRepo
      .createQueryBuilder('subscriber')
      .leftJoinAndSelect('subscriber.preferences', 'preference')
      .where('subscriber.deleted_at IS NULL');

    if (query.status) {
      qb.andWhere('subscriber.status = :status', { status: query.status });
    }

    if (query.locale) {
      qb.andWhere('subscriber.locale = :locale', { locale: query.locale });
    }

    if (query.topic) {
      qb.andWhere(
        'EXISTS (SELECT 1 FROM newsletter_preferences np WHERE np.subscriber_id = subscriber.id AND np.topic = :topic AND np.enabled = true AND np.deleted_at IS NULL)',
        { topic: query.topic },
      );
    }

    qb.orderBy('subscriber.created_at', 'DESC')
      .addOrderBy('subscriber.id', 'DESC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit);

    const [items, total] = await qb.getManyAndCount();
    return { items, total };
  }
}
