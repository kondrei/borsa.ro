import type { UserActionTokenPurpose } from '@borsa/shared';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { EntityManager, Repository } from 'typeorm';
import { UserActionTokenEntity } from '../entities/user-action-token.entity.js';

export interface CreateUserActionTokenInput {
  readonly userId: number;
  readonly purpose: UserActionTokenPurpose;
  readonly tokenHash: string;
  readonly expiresAt: Date;
  readonly metadata?: Record<string, unknown> | null;
}

@Injectable()
export class UserActionTokenRepository {
  public constructor(
    @InjectRepository(UserActionTokenEntity)
    private readonly repository: Repository<UserActionTokenEntity>,
  ) {}

  private repo(manager?: EntityManager): Repository<UserActionTokenEntity> {
    return manager ? manager.getRepository(UserActionTokenEntity) : this.repository;
  }

  public createAndSave(
    input: CreateUserActionTokenInput,
    manager?: EntityManager,
  ): Promise<UserActionTokenEntity> {
    const repository = this.repo(manager);
    const entity = repository.create({
      userId: input.userId,
      purpose: input.purpose,
      tokenHash: input.tokenHash,
      expiresAt: input.expiresAt,
      usedAt: null,
      revokedAt: null,
      metadata: input.metadata ?? null,
    });
    return repository.save(entity);
  }

  public findByTokenHashAndPurpose(
    tokenHash: string,
    purpose: UserActionTokenPurpose,
    manager?: EntityManager,
  ): Promise<UserActionTokenEntity | null> {
    return this.repo(manager).findOne({
      where: { tokenHash, purpose },
      relations: { user: true },
    });
  }

  public async markUsed(tokenId: number, usedAt: Date, manager?: EntityManager): Promise<boolean> {
    const result = await this.repo(manager)
      .createQueryBuilder()
      .update(UserActionTokenEntity)
      .set({ usedAt })
      .where('id = :tokenId', { tokenId })
      .andWhere('used_at IS NULL')
      .andWhere('revoked_at IS NULL')
      .returning('id')
      .execute();

    return (result.affected ?? 0) > 0;
  }

  public async revokeActiveForUserAndPurpose(
    userId: number,
    purpose: UserActionTokenPurpose,
    revokedAt: Date,
    manager?: EntityManager,
  ): Promise<number> {
    const result = await this.repo(manager)
      .createQueryBuilder()
      .update(UserActionTokenEntity)
      .set({ revokedAt })
      .where('user_id = :userId', { userId })
      .andWhere('purpose = :purpose', { purpose })
      .andWhere('used_at IS NULL')
      .andWhere('revoked_at IS NULL')
      .returning('id')
      .execute();

    return result.affected ?? 0;
  }
}
