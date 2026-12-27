import {
  type ListAdminUsersQuery,
  USER_ROLE,
  USER_STATUS,
  type UserRole,
  type UserStatus,
} from '@borsa/shared';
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

  public async updateDisplayName(
    userId: number,
    displayName: string,
    manager?: EntityManager,
  ): Promise<boolean> {
    const result = await this.repo(manager)
      .createQueryBuilder()
      .update(UserEntity)
      .set({ displayName: displayName.trim() })
      .where('id = :userId', { userId })
      .andWhere('deleted_at IS NULL')
      .execute();

    return (result.affected ?? 0) > 0;
  }

  public async updatePasswordHash(
    userId: number,
    passwordHash: string,
    manager?: EntityManager,
  ): Promise<boolean> {
    const result = await this.repo(manager)
      .createQueryBuilder()
      .update(UserEntity)
      .set({ passwordHash })
      .where('id = :userId', { userId })
      .andWhere('deleted_at IS NULL')
      .execute();

    return (result.affected ?? 0) > 0;
  }

  public async markEmailVerified(
    userId: number,
    verifiedAt: Date,
    activatePending: boolean,
    manager?: EntityManager,
  ): Promise<boolean> {
    const updates: Partial<UserEntity> = activatePending
      ? { emailVerifiedAt: verifiedAt, status: USER_STATUS.ACTIVE }
      : { emailVerifiedAt: verifiedAt };

    const result = await this.repo(manager)
      .createQueryBuilder()
      .update(UserEntity)
      .set(updates)
      .where('id = :userId', { userId })
      .andWhere('deleted_at IS NULL')
      .execute();

    return (result.affected ?? 0) > 0;
  }

  public async updateStatus(
    userId: number,
    status: UserStatus,
    manager?: EntityManager,
  ): Promise<boolean> {
    const result = await this.repo(manager)
      .createQueryBuilder()
      .update(UserEntity)
      .set({ status })
      .where('id = :userId', { userId })
      .andWhere('deleted_at IS NULL')
      .execute();

    return (result.affected ?? 0) > 0;
  }

  public async activateInvitedUser(
    userId: number,
    input: {
      readonly passwordHash: string;
      readonly displayName: string;
      readonly verifiedAt: Date;
    },
    manager?: EntityManager,
  ): Promise<boolean> {
    const result = await this.repo(manager)
      .createQueryBuilder()
      .update(UserEntity)
      .set({
        passwordHash: input.passwordHash,
        displayName: input.displayName.trim(),
        emailVerifiedAt: input.verifiedAt,
        status: USER_STATUS.ACTIVE,
        lastLoginAt: input.verifiedAt,
      })
      .where('id = :userId', { userId })
      .andWhere('deleted_at IS NULL')
      .execute();

    return (result.affected ?? 0) > 0;
  }

  public async findPaginatedAdmin(
    query: ListAdminUsersQuery,
    manager?: EntityManager,
  ): Promise<{ readonly items: UserEntity[]; readonly total: number }> {
    const qb = this.repo(manager).createQueryBuilder('user');

    if (query.role) {
      qb.andWhere('user.role = :role', { role: query.role });
    }

    if (query.status) {
      qb.andWhere('user.status = :status', { status: query.status });
    }

    if (query.search) {
      const escaped = query.search.replace(/[%_\\]/g, '\\$&');
      const pattern = `%${escaped}%`;
      qb.andWhere(
        "(user.email ILIKE :pattern ESCAPE '\\' OR user.display_name ILIKE :pattern ESCAPE '\\')",
        {
          pattern,
        },
      );
    }

    qb.orderBy('user.createdAt', 'DESC')
      .addOrderBy('user.id', 'DESC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit);

    const [items, total] = await qb.getManyAndCount();
    return { items, total };
  }
}
