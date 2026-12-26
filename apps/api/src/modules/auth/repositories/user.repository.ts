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

  public findById(id: string, manager?: EntityManager): Promise<UserEntity | null> {
    return this.repo(manager).findOneBy({ id });
  }

  public findByEmail(email: string, manager?: EntityManager): Promise<UserEntity | null> {
    return this.repo(manager).findOneBy({ email: email.trim().toLowerCase() });
  }

  public existsById(id: string, manager?: EntityManager): Promise<boolean> {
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
    userId: string,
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
}
