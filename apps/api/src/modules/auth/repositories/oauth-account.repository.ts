import type { OAuthProvider } from '@borsa/shared';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { EntityManager, Repository } from 'typeorm';
import { OAuthAccountEntity } from '../entities/oauth-account.entity.js';

export interface CreateOAuthAccountInput {
  readonly userId: string;
  readonly provider: OAuthProvider;
  readonly providerUserId: string;
  readonly providerEmail: string | null;
}

@Injectable()
export class OAuthAccountRepository {
  public constructor(
    @InjectRepository(OAuthAccountEntity)
    private readonly repository: Repository<OAuthAccountEntity>,
  ) {}

  private repo(manager?: EntityManager): Repository<OAuthAccountEntity> {
    return manager ? manager.getRepository(OAuthAccountEntity) : this.repository;
  }

  public findByProviderSubject(
    provider: OAuthProvider,
    providerUserId: string,
    manager?: EntityManager,
  ): Promise<OAuthAccountEntity | null> {
    return this.repo(manager).findOne({
      where: { provider, providerUserId },
      relations: { user: true },
    });
  }

  public findByUserAndProvider(
    userId: string,
    provider: OAuthProvider,
    manager?: EntityManager,
  ): Promise<OAuthAccountEntity | null> {
    return this.repo(manager).findOneBy({ userId, provider });
  }

  public createAndSave(
    input: CreateOAuthAccountInput,
    manager?: EntityManager,
  ): Promise<OAuthAccountEntity> {
    const repository = this.repo(manager);
    const entity = repository.create({
      userId: input.userId,
      provider: input.provider,
      providerUserId: input.providerUserId,
      providerEmail: input.providerEmail,
    });
    return repository.save(entity);
  }
}
