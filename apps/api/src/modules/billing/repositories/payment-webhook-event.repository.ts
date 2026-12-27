import type { ListWebhookEventsQuery, PaymentProvider, WebhookEventStatus } from '@borsa/shared';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { EntityManager, Repository } from 'typeorm';
import { PaymentWebhookEventEntity } from '../entities/payment-webhook-event.entity.js';

export interface CreateWebhookEventData {
  readonly provider: PaymentProvider;
  readonly providerEventId: string;
  readonly eventType: string;
  readonly signatureVerified: boolean;
  readonly payloadHash: string;
  readonly payload: Record<string, unknown>;
  readonly status: WebhookEventStatus;
}

@Injectable()
export class PaymentWebhookEventRepository {
  public constructor(
    @InjectRepository(PaymentWebhookEventEntity)
    private readonly repository: Repository<PaymentWebhookEventEntity>,
  ) {}

  private repo(manager?: EntityManager): Repository<PaymentWebhookEventEntity> {
    return manager ? manager.getRepository(PaymentWebhookEventEntity) : this.repository;
  }

  public findByProviderEventId(
    provider: PaymentProvider,
    providerEventId: string,
    manager?: EntityManager,
  ): Promise<PaymentWebhookEventEntity | null> {
    return this.repo(manager).findOneBy({ provider, providerEventId });
  }

  public createAndSave(
    data: CreateWebhookEventData,
    manager?: EntityManager,
  ): Promise<PaymentWebhookEventEntity> {
    const repository = this.repo(manager);
    const entity = repository.create({
      provider: data.provider,
      providerEventId: data.providerEventId,
      eventType: data.eventType,
      signatureVerified: data.signatureVerified,
      payloadHash: data.payloadHash,
      payload: data.payload,
      status: data.status,
      subscriptionId: null,
      processedAt: null,
      errorMessage: null,
    });
    return repository.save(entity);
  }

  public save(
    entity: PaymentWebhookEventEntity,
    manager?: EntityManager,
  ): Promise<PaymentWebhookEventEntity> {
    return this.repo(manager).save(entity);
  }

  public async findPaginated(
    query: ListWebhookEventsQuery,
  ): Promise<{ readonly items: readonly PaymentWebhookEventEntity[]; readonly total: number }> {
    const qb = this.repository.createQueryBuilder('event');

    if (query.provider) {
      qb.andWhere('event.provider = :provider', { provider: query.provider });
    }
    if (query.status) {
      qb.andWhere('event.status = :status', { status: query.status });
    }

    qb.orderBy('event.createdAt', 'DESC')
      .addOrderBy('event.id', 'DESC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit);

    const [items, total] = await qb.getManyAndCount();
    return { items, total };
  }
}
