import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { type EntityManager, IsNull, MoreThan, type Repository } from 'typeorm';
import {
  type SessionRevocationReason,
  UserSessionEntity,
} from '../entities/user-session.entity.js';

export interface CreateSessionInput {
  readonly userId: number;
  readonly familyId: string;
  readonly tokenHash: string;
  readonly expiresAt: Date;
  readonly ipAddress: string | null;
  readonly userAgent: string | null;
}

@Injectable()
export class UserSessionRepository {
  public constructor(
    @InjectRepository(UserSessionEntity)
    private readonly repository: Repository<UserSessionEntity>,
  ) {}

  private repo(manager?: EntityManager): Repository<UserSessionEntity> {
    return manager ? manager.getRepository(UserSessionEntity) : this.repository;
  }

  public findById(id: number, manager?: EntityManager): Promise<UserSessionEntity | null> {
    return this.repo(manager).findOneBy({ id });
  }

  public findByTokenHash(
    tokenHash: string,
    manager?: EntityManager,
  ): Promise<UserSessionEntity | null> {
    return this.repo(manager).findOne({
      where: { tokenHash },
      relations: { user: true },
    });
  }

  public findActiveByUserId(
    userId: number,
    now: Date,
    manager?: EntityManager,
  ): Promise<UserSessionEntity[]> {
    return this.repo(manager).find({
      where: {
        userId,
        revokedAt: IsNull(),
        expiresAt: MoreThan(now),
      },
      order: { createdAt: 'DESC' },
    });
  }

  public createAndSave(
    input: CreateSessionInput,
    manager?: EntityManager,
  ): Promise<UserSessionEntity> {
    const repository = this.repo(manager);
    const entity = repository.create({
      userId: input.userId,
      familyId: input.familyId,
      tokenHash: input.tokenHash,
      expiresAt: input.expiresAt,
      revokedAt: null,
      revokedReason: null,
      replacedBySessionId: null,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
      lastUsedAt: null,
    });
    return repository.save(entity);
  }

  public async markRotated(
    sessionId: number,
    replacedBySessionId: number,
    rotatedAt: Date,
    manager?: EntityManager,
  ): Promise<boolean> {
    const result = await this.repo(manager)
      .createQueryBuilder()
      .update(UserSessionEntity)
      .set({
        revokedAt: rotatedAt,
        revokedReason: 'rotated',
        replacedBySessionId,
        lastUsedAt: rotatedAt,
      })
      .where('id = :sessionId', { sessionId })
      .andWhere('revoked_at IS NULL')
      .returning('id')
      .execute();

    return (result.affected ?? 0) > 0;
  }

  public async revokeById(
    sessionId: number,
    reason: SessionRevocationReason,
    revokedAt: Date,
    manager?: EntityManager,
  ): Promise<number> {
    const result = await this.repo(manager)
      .createQueryBuilder()
      .update(UserSessionEntity)
      .set({
        revokedAt,
        revokedReason: reason,
      })
      .where('id = :sessionId', { sessionId })
      .andWhere('revoked_at IS NULL')
      .returning('id')
      .execute();

    return result.affected ?? 0;
  }

  public async revokeFamily(
    familyId: string,
    reason: SessionRevocationReason,
    revokedAt: Date,
    manager?: EntityManager,
  ): Promise<number> {
    const result = await this.repo(manager)
      .createQueryBuilder()
      .update(UserSessionEntity)
      .set({
        revokedAt,
        revokedReason: reason,
      })
      .where('family_id = :familyId', { familyId })
      .andWhere('revoked_at IS NULL')
      .returning('id')
      .execute();

    return result.affected ?? 0;
  }

  public async revokeAllForUser(
    userId: number,
    reason: SessionRevocationReason,
    revokedAt: Date,
    manager?: EntityManager,
  ): Promise<number> {
    const result = await this.repo(manager)
      .createQueryBuilder()
      .update(UserSessionEntity)
      .set({
        revokedAt,
        revokedReason: reason,
      })
      .where('user_id = :userId', { userId })
      .andWhere('revoked_at IS NULL')
      .returning('id')
      .execute();

    return result.affected ?? 0;
  }

  public async revokeAllOtherForUser(
    userId: number,
    excludeSessionId: number,
    reason: SessionRevocationReason,
    revokedAt: Date,
    manager?: EntityManager,
  ): Promise<number> {
    const result = await this.repo(manager)
      .createQueryBuilder()
      .update(UserSessionEntity)
      .set({
        revokedAt,
        revokedReason: reason,
      })
      .where('user_id = :userId', { userId })
      .andWhere('id != :excludeSessionId', { excludeSessionId })
      .andWhere('revoked_at IS NULL')
      .returning('id')
      .execute();

    return result.affected ?? 0;
  }
}
