import { Injectable } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import type { UserRolePromotionPort } from '../../../common/ports/user-role-promotion.port.js';
import { UserRepository } from '../repositories/user.repository.js';

@Injectable()
export class UserRolePromotionAdapter implements UserRolePromotionPort {
  public constructor(private readonly userRepository: UserRepository) {}

  public promoteToBusinessOwner(userId: number, manager?: EntityManager): Promise<boolean> {
    return this.userRepository.promoteMemberToBusinessOwner(userId, manager);
  }
}
