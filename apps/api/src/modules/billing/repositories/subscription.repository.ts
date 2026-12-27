import type {
  BillingCustomerDetails,
  ListSubscriptionsQuery,
  PaymentProvider,
  SubscriptionStatus,
} from '@borsa/shared';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { EntityManager, Repository } from 'typeorm';
import { SubscriptionEntity } from '../entities/subscription.entity.js';

export interface CreateSubscriptionData {
  readonly userId: number;
  readonly planId: number;
  readonly businessListingId: number | null;
  readonly provider: PaymentProvider;
  readonly status: SubscriptionStatus;
  readonly billingDetails: BillingCustomerDetails | null;
}

@Injectable()
export class SubscriptionRepository {
  public constructor(
    @InjectRepository(SubscriptionEntity)
    private readonly repository: Repository<SubscriptionEntity>,
  ) {}

  private repo(manager?: EntityManager): Repository<SubscriptionEntity> {
    return manager ? manager.getRepository(SubscriptionEntity) : this.repository;
  }

  public findById(id: number, manager?: EntityManager): Promise<SubscriptionEntity | null> {
    return this.repo(manager).findOneBy({ id });
  }

  public findByIdWithPlan(id: number, manager?: EntityManager): Promise<SubscriptionEntity | null> {
    return this.repo(manager).findOne({
      where: { id },
      relations: { plan: true },
    });
  }

  public findByProviderSubscriptionId(
    provider: PaymentProvider,
    providerSubscriptionId: string,
    manager?: EntityManager,
  ): Promise<SubscriptionEntity | null> {
    return this.repo(manager).findOne({
      where: { provider, providerSubscriptionId },
      relations: { plan: true },
    });
  }

  public createAndSave(
    data: CreateSubscriptionData,
    manager?: EntityManager,
  ): Promise<SubscriptionEntity> {
    const repository = this.repo(manager);
    const entity = repository.create({
      userId: data.userId,
      planId: data.planId,
      businessListingId: data.businessListingId,
      provider: data.provider,
      providerCustomerId: null,
      providerSubscriptionId: null,
      checkoutUrl: null,
      status: data.status,
      currentPeriodStart: null,
      currentPeriodEnd: null,
      cancelAtPeriodEnd: false,
      canceledAt: null,
      billingDetails: data.billingDetails,
    });
    return repository.save(entity);
  }

  public save(entity: SubscriptionEntity, manager?: EntityManager): Promise<SubscriptionEntity> {
    return this.repo(manager).save(entity);
  }

  public async findPaginated(
    query: ListSubscriptionsQuery,
    options?: { readonly userId?: number },
  ): Promise<{ readonly items: readonly SubscriptionEntity[]; readonly total: number }> {
    const qb = this.repository
      .createQueryBuilder('subscription')
      .leftJoinAndSelect('subscription.plan', 'plan');

    const effectiveUserId = options?.userId ?? query.userId;
    if (effectiveUserId !== undefined) {
      qb.andWhere('subscription.userId = :userId', { userId: effectiveUserId });
    }
    if (query.status) {
      qb.andWhere('subscription.status = :status', { status: query.status });
    }
    if (query.provider) {
      qb.andWhere('subscription.provider = :provider', { provider: query.provider });
    }
    if (query.planId !== undefined) {
      qb.andWhere('subscription.planId = :planId', { planId: query.planId });
    }

    qb.orderBy('subscription.createdAt', 'DESC')
      .addOrderBy('subscription.id', 'DESC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit);

    const [items, total] = await qb.getManyAndCount();
    return { items, total };
  }
}
