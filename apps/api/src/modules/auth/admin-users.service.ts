import type { UpdateUserRoleRequest, UpdateUserRoleResponse } from '@borsa/shared';
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DataSource } from 'typeorm';
import { type AuditLogEventPayload, DOMAIN_EVENT } from '../../common/events/domain-events.js';
import type { AuthenticatedUser } from '../../common/ports/user-read.port.js';
import { AuthMapper } from './auth.mapper.js';
import { UserSessionRepository } from './repositories/user-session.repository.js';
import { UserRepository } from './repositories/user.repository.js';

@Injectable()
export class AdminUsersService {
  public constructor(
    private readonly dataSource: DataSource,
    private readonly userRepository: UserRepository,
    private readonly userSessionRepository: UserSessionRepository,
    private readonly authMapper: AuthMapper,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  public async updateUserRole(
    targetUserId: number,
    actor: AuthenticatedUser,
    input: UpdateUserRoleRequest,
    correlationId: string | null,
  ): Promise<UpdateUserRoleResponse> {
    if (actor.id === targetUserId) {
      throw new ConflictException('Administrators cannot change their own role.');
    }

    const now = new Date();
    const { updatedUser, previousRole, revokedSessionsCount } = await this.dataSource.transaction(
      async (manager) => {
        const user = await this.userRepository.findById(targetUserId, manager);
        if (!user) {
          throw new NotFoundException('User not found.');
        }

        const priorRole = user.role;
        if (priorRole === input.role) {
          return {
            updatedUser: user,
            previousRole: priorRole,
            revokedSessionsCount: 0,
          };
        }

        await this.userRepository.updateRole(user.id, input.role, manager);
        const revoked = await this.userSessionRepository.revokeAllForUser(
          user.id,
          'revoked',
          now,
          manager,
        );

        user.role = input.role;

        return {
          updatedUser: user,
          previousRole: priorRole,
          revokedSessionsCount: revoked,
        };
      },
    );

    if (previousRole !== updatedUser.role) {
      const payload: AuditLogEventPayload = {
        actorId: actor.id,
        actorRole: actor.role,
        action: DOMAIN_EVENT.USER_ROLE_CHANGED,
        targetType: 'user',
        targetId: updatedUser.id,
        correlationId,
        metadata: {
          previousRole,
          nextRole: updatedUser.role,
          revokedSessionsCount,
          reason: input.reason ?? null,
        },
        occurredAt: now,
      };
      await this.eventEmitter.emitAsync(DOMAIN_EVENT.AUDIT_LOG_RECORD, payload);
    }

    return {
      user: this.authMapper.toUserResponse(updatedUser),
      previousRole,
      revokedSessionsCount,
    };
  }
}
