import { USER_ROLE, USER_STATUS, type UserRole, type UserStatus } from '@borsa/shared';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { EntityManager, Repository } from 'typeorm';
import { UserEntity } from '../entities/user.entity.js';

export interface CreateUserInput {
  readonly email: string;
  readonly passwordHash: string | null;
  readonly displayName: string;
  readonly role?: UserRole;
  readonly status?: UserStatus;
  readonly emailVerifiedAt?: Date | null;
}

@Injectable()
export class UserRepository {
  public constructor(
    @InjectRepository(UserEntity)
    private readonly repository: Repository<UserEntity>,
  ) {}

  private repo(manager?: EntityManager): Repository<UserEntity> {
    return manager ? manager.getRepository(UserEntity) : this.repository;
  }

  public findById(id: number, manager?: EntityManager): Promise<UserEntity | null> {
    return this.repo(manager).findOneBy({ id });
  }

  public findByEmail(email: string, manager?: EntityManager): Promise<UserEntity | null> {
    return this.repo(manager).findOneBy({ email: email.trim().toLowerCase() });
  }

  public existsById(id: number, manager?: EntityManager): Promise<boolean> {
    return this.repo(manager).existsBy({ id });
  }

  public existsByEmail(email: string, manager?: EntityManager): Promise<boolean> {
    return this.repo(manager).existsBy({ email: email.trim().toLowerCase() });
  }

  public createAndSave(input: CreateUserInput, manager?: EntityManager): Promise<UserEntity> {
    const repository = this.repo(manager);
    const entity = repository.create({
      email: input.email.trim().toLowerCase(),
      passwordHash: input.passwordHash,
      displayName: input.displayName.trim(),
      role: input.role ?? USER_ROLE.MEMBER,
      status: input.status ?? USER_STATUS.ACTIVE,
      emailVerifiedAt: input.emailVerifiedAt ?? null,
      lastLoginAt: null,
    });
    return repository.save(entity);
  }

  public async recordLastLogin(
    userId: number,
    loggedInAt: Date,
    manager?: EntityManager,
  ): Promise<void> {
    await this.repo(manager)
      .createQueryBuilder()
      .update(UserEntity)
      .set({ lastLoginAt: loggedInAt })
      .where('id = :userId', { userId })
      .execute();
  }

  public async promoteMemberToBusinessOwner(
    userId: number,
    manager?: EntityManager,
  ): Promise<boolean> {
    const result = await this.repo(manager)
      .createQueryBuilder()
      .update(UserEntity)
      .set({ role: USER_ROLE.BUSINESS_OWNER })
      .where('id = :userId', { userId })
      .andWhere('role = :currentRole', { currentRole: USER_ROLE.MEMBER })
      .andWhere('deleted_at IS NULL')
      .execute();

    return (result.affected ?? 0) > 0;
  }

  public async updateRole(
    userId: number,
    role: UserRole,
    manager?: EntityManager,
  ): Promise<boolean> {
    const result = await this.repo(manager)
      .createQueryBuilder()
      .update(UserEntity)
      .set({ role })
      .where('id = :userId', { userId })
      .andWhere('deleted_at IS NULL')
      .execute();

    return (result.affected ?? 0) > 0;
  }
}
