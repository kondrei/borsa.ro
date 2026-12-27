import type {
  BillingCurrency,
  BillingInterval,
  ListPlansQuery,
  PlanFeatures,
  PlanTarget,
  ProviderPriceIds,
} from '@borsa/shared';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { EntityManager, Repository } from 'typeorm';
import { PlanEntity } from '../entities/plan.entity.js';

export interface CreatePlanData {
  readonly code: string;
  readonly name: string;
  readonly description: string | null;
  readonly target: PlanTarget;
  readonly interval: BillingInterval;
  readonly amountMinor: number;
  readonly currency: BillingCurrency;
  readonly vatRateBps: number;
  readonly isActive: boolean;
  readonly providerPriceIds: ProviderPriceIds;
  readonly features: PlanFeatures;
}

@Injectable()
export class PlanRepository {
  public constructor(
    @InjectRepository(PlanEntity)
    private readonly repository: Repository<PlanEntity>,
  ) {}

  private repo(manager?: EntityManager): Repository<PlanEntity> {
    return manager ? manager.getRepository(PlanEntity) : this.repository;
  }

  public findById(id: number, manager?: EntityManager): Promise<PlanEntity | null> {
    return this.repo(manager).findOneBy({ id });
  }

  public findByCode(code: string, manager?: EntityManager): Promise<PlanEntity | null> {
    return this.repo(manager).findOneBy({ code });
  }

  public existsByCode(code: string, manager?: EntityManager): Promise<boolean> {
    return this.repo(manager).existsBy({ code });
  }

  public createAndSave(data: CreatePlanData, manager?: EntityManager): Promise<PlanEntity> {
    const repository = this.repo(manager);
    const entity = repository.create({
      code: data.code,
      name: data.name,
      description: data.description,
      target: data.target,
      interval: data.interval,
      amountMinor: data.amountMinor,
      currency: data.currency,
      vatRateBps: data.vatRateBps,
      isActive: data.isActive,
      providerPriceIds: data.providerPriceIds,
      features: data.features,
    });
    return repository.save(entity);
  }

  public save(entity: PlanEntity, manager?: EntityManager): Promise<PlanEntity> {
    return this.repo(manager).save(entity);
  }

  public async findPaginated(
    query: ListPlansQuery,
    options?: { readonly forceActiveOnly?: boolean },
  ): Promise<{ readonly items: readonly PlanEntity[]; readonly total: number }> {
    const qb = this.repository.createQueryBuilder('plan');

    if (query.target) {
      qb.andWhere('plan.target = :target', { target: query.target });
    }
    if (query.interval) {
      qb.andWhere('plan.interval = :interval', { interval: query.interval });
    }
    if (query.currency) {
      qb.andWhere('plan.currency = :currency', { currency: query.currency });
    }
    if (options?.forceActiveOnly) {
      qb.andWhere('plan.isActive = :isActive', { isActive: true });
    } else if (query.isActive !== undefined) {
      qb.andWhere('plan.isActive = :isActive', { isActive: query.isActive });
    }

    qb.orderBy('plan.amountMinor', 'ASC')
      .addOrderBy('plan.id', 'ASC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit);

    const [items, total] = await qb.getManyAndCount();
    return { items, total };
  }
}
