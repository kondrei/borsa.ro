import type {
  CommunityPostStatus,
  ModerationDecisionAction,
  ModerationTargetType,
} from '@borsa/shared';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { EntityManager, Repository } from 'typeorm';
import { ModerationDecisionEntity } from '../entities/moderation-decision.entity.js';

export interface CreateModerationDecisionData {
  readonly targetType: ModerationTargetType;
  readonly targetId: number;
  readonly moderatorId: number;
  readonly action: ModerationDecisionAction;
  readonly previousStatus: CommunityPostStatus;
  readonly nextStatus: CommunityPostStatus;
  readonly reason: string | null;
}

@Injectable()
export class ModerationDecisionRepository {
  public constructor(
    @InjectRepository(ModerationDecisionEntity)
    private readonly repository: Repository<ModerationDecisionEntity>,
  ) {}

  private repo(manager?: EntityManager): Repository<ModerationDecisionEntity> {
    return manager ? manager.getRepository(ModerationDecisionEntity) : this.repository;
  }

  public createAndSave(
    data: CreateModerationDecisionData,
    manager?: EntityManager,
  ): Promise<ModerationDecisionEntity> {
    const repository = this.repo(manager);
    const entity = repository.create({
      targetType: data.targetType,
      targetId: data.targetId,
      moderatorId: data.moderatorId,
      action: data.action,
      previousStatus: data.previousStatus,
      nextStatus: data.nextStatus,
      reason: data.reason,
    });
    return repository.save(entity);
  }

  public findByTarget(
    targetType: ModerationTargetType,
    targetId: number,
  ): Promise<ModerationDecisionEntity[]> {
    return this.repository.find({
      where: { targetType, targetId },
      order: { createdAt: 'DESC', id: 'DESC' },
    });
  }
}
