import type { AuthUserResponse, UpdateProfileRequest } from '@borsa/shared';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DataSource } from 'typeorm';
import { type AuditLogEventPayload, DOMAIN_EVENT } from '../../common/events/domain-events.js';
import type { AuthenticatedUser } from '../../common/ports/user-read.port.js';
import { AuthMapper } from './auth.mapper.js';
import { UserRepository } from './repositories/user.repository.js';

@Injectable()
export class UsersService {
  public constructor(
    private readonly dataSource: DataSource,
    private readonly userRepository: UserRepository,
    private readonly authMapper: AuthMapper,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  public async getMe(currentUser: AuthenticatedUser): Promise<AuthUserResponse> {
    const user = await this.userRepository.findById(currentUser.id);
    if (!user) {
      throw new NotFoundException('User account not found.');
    }
    return this.authMapper.toUserResponse(user);
  }

  public async updateMe(
    currentUser: AuthenticatedUser,
    dto: UpdateProfileRequest,
    correlationId: string | null = null,
  ): Promise<AuthUserResponse> {
    const now = new Date();
    const trimmedDisplayName = dto.displayName.trim();

    const { updatedUser, previousDisplayName } = await this.dataSource.transaction(
      async (manager) => {
        const user = await this.userRepository.findById(currentUser.id, manager);
        if (!user) {
          throw new NotFoundException('User account not found.');
        }

        const priorDisplayName = user.displayName;
        if (priorDisplayName === trimmedDisplayName) {
          return {
            updatedUser: user,
            previousDisplayName: priorDisplayName,
          };
        }

        await this.userRepository.updateDisplayName(user.id, trimmedDisplayName, manager);
        user.displayName = trimmedDisplayName;

        return {
          updatedUser: user,
          previousDisplayName: priorDisplayName,
        };
      },
    );

    if (previousDisplayName !== updatedUser.displayName) {
      const payload: AuditLogEventPayload = {
        actorId: currentUser.id,
        actorRole: currentUser.role,
        action: DOMAIN_EVENT.USER_PROFILE_UPDATED,
        targetType: 'user',
        targetId: updatedUser.id,
        correlationId,
        metadata: {
          changedFields: ['displayName'],
          previousDisplayName,
          nextDisplayName: updatedUser.displayName,
        },
        occurredAt: now,
      };
      await this.eventEmitter.emitAsync(DOMAIN_EVENT.AUDIT_LOG_RECORD, payload);
    }

    return this.authMapper.toUserResponse(updatedUser);
  }
}
