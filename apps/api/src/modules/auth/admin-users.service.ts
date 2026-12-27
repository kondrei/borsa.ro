import {
  type AuthUserResponse,
  type CreateAdminInvitationRequest,
  type CreateAdminInvitationResponse,
  type ListAdminUsersQuery,
  type PaginatedResult,
  type UpdateUserRoleRequest,
  type UpdateUserRoleResponse,
  type UpdateUserStatusRequest,
  type UpdateUserStatusResponse,
  USER_ACTION_TOKEN_PURPOSE,
  USER_STATUS,
} from '@borsa/shared';
import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DataSource } from 'typeorm';
import { type AuditLogEventPayload, DOMAIN_EVENT } from '../../common/events/domain-events.js';
import { createPaginatedResult } from '../../common/pagination/paginated-result.js';
import {
  MAIL_PROVIDER_PORT,
  type MailProviderPort,
} from '../../common/ports/mail-provider.port.js';
import type { AuthenticatedUser } from '../../common/ports/user-read.port.js';
import { AppConfigService } from '../../core/config/app-config.service.js';
import { AuthMapper } from './auth.mapper.js';
import { UserActionTokenRepository } from './repositories/user-action-token.repository.js';
import { UserSessionRepository } from './repositories/user-session.repository.js';
import { UserRepository } from './repositories/user.repository.js';
import { TokenService } from './token.service.js';

@Injectable()
export class AdminUsersService {
  public constructor(
    private readonly dataSource: DataSource,
    private readonly userRepository: UserRepository,
    private readonly userSessionRepository: UserSessionRepository,
    private readonly userActionTokenRepository: UserActionTokenRepository,
    private readonly tokenService: TokenService,
    private readonly config: AppConfigService,
    @Inject(MAIL_PROVIDER_PORT)
    private readonly mailProvider: MailProviderPort,
    private readonly authMapper: AuthMapper,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  public async listUsers(query: ListAdminUsersQuery): Promise<PaginatedResult<AuthUserResponse>> {
    const { items, total } = await this.userRepository.findPaginatedAdmin(query);
    return createPaginatedResult(
      items.map((user) => this.authMapper.toUserResponse(user)),
      total,
      query,
    );
  }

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

  public async updateUserStatus(
    targetUserId: number,
    actor: AuthenticatedUser,
    input: UpdateUserStatusRequest,
    correlationId: string | null,
  ): Promise<UpdateUserStatusResponse> {
    if (actor.id === targetUserId && input.status === USER_STATUS.SUSPENDED) {
      throw new ConflictException('Administrators cannot suspend their own account.');
    }

    const now = new Date();
    const { updatedUser, previousStatus, revokedSessionsCount } = await this.dataSource.transaction(
      async (manager) => {
        const user = await this.userRepository.findById(targetUserId, manager);
        if (!user) {
          throw new NotFoundException('User not found.');
        }

        const priorStatus = user.status;
        if (priorStatus === input.status) {
          return {
            updatedUser: user,
            previousStatus: priorStatus,
            revokedSessionsCount: 0,
          };
        }

        await this.userRepository.updateStatus(user.id, input.status, manager);

        let revoked = 0;
        if (input.status === USER_STATUS.SUSPENDED) {
          revoked = await this.userSessionRepository.revokeAllForUser(
            user.id,
            'account_suspended',
            now,
            manager,
          );
        }

        user.status = input.status;

        return {
          updatedUser: user,
          previousStatus: priorStatus,
          revokedSessionsCount: revoked,
        };
      },
    );

    if (previousStatus !== updatedUser.status) {
      const payload: AuditLogEventPayload = {
        actorId: actor.id,
        actorRole: actor.role,
        action: DOMAIN_EVENT.USER_STATUS_CHANGED,
        targetType: 'user',
        targetId: updatedUser.id,
        correlationId,
        metadata: {
          previousStatus,
          nextStatus: updatedUser.status,
          revokedSessionsCount,
          reason: input.reason ?? null,
        },
        occurredAt: now,
      };
      await this.eventEmitter.emitAsync(DOMAIN_EVENT.AUDIT_LOG_RECORD, payload);
    }

    return {
      user: this.authMapper.toUserResponse(updatedUser),
      previousStatus,
      revokedSessionsCount,
    };
  }

  public async createInvitation(
    actor: AuthenticatedUser,
    input: CreateAdminInvitationRequest,
    correlationId: string | null,
  ): Promise<CreateAdminInvitationResponse> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + this.config.authAdminInviteTtlSeconds * 1000);
    const rawToken = this.tokenService.generateActionToken();
    const tokenHash = this.tokenService.hashActionToken(rawToken);

    const invitedUser = await this.dataSource.transaction(async (manager) => {
      const existing = await this.userRepository.findByEmail(normalizedEmail, manager);
      if (existing) {
        if (
          existing.status !== USER_STATUS.PENDING_VERIFICATION ||
          existing.passwordHash !== null
        ) {
          throw new ConflictException('An active account with this email address already exists.');
        }

        await this.userRepository.updateRole(existing.id, input.role, manager);
        await this.userRepository.updateDisplayName(existing.id, input.displayName, manager);
        await this.userActionTokenRepository.revokeActiveForUserAndPurpose(
          existing.id,
          USER_ACTION_TOKEN_PURPOSE.ADMIN_INVITE,
          now,
          manager,
        );
        await this.userActionTokenRepository.createAndSave(
          {
            userId: existing.id,
            purpose: USER_ACTION_TOKEN_PURPOSE.ADMIN_INVITE,
            tokenHash,
            expiresAt,
            metadata: {
              invitedByUserId: actor.id,
              invitedRole: input.role,
            },
          },
          manager,
        );

        existing.role = input.role;
        existing.displayName = input.displayName.trim();
        return existing;
      }

      const created = await this.userRepository.createAndSave(
        {
          email: normalizedEmail,
          passwordHash: null,
          displayName: input.displayName,
          role: input.role,
          status: USER_STATUS.PENDING_VERIFICATION,
          emailVerifiedAt: null,
        },
        manager,
      );

      await this.userActionTokenRepository.createAndSave(
        {
          userId: created.id,
          purpose: USER_ACTION_TOKEN_PURPOSE.ADMIN_INVITE,
          tokenHash,
          expiresAt,
          metadata: {
            invitedByUserId: actor.id,
            invitedRole: input.role,
          },
        },
        manager,
      );

      return created;
    });

    const inviteUrl = `${this.config.authPublicBaseUrl.replace(/\/+$/, '')}/auth/accept-invitation?token=${encodeURIComponent(rawToken)}`;
    await this.mailProvider.sendMail({
      to: invitedUser.email,
      subject: 'Invitație în echipa Borșa.ro',
      text: `Ai fost invitat pe Borșa.ro cu rolul ${invitedUser.role}. Activează contul accesând: ${inviteUrl}`,
      html: `<p>Ai fost invitat pe <strong>Borșa.ro</strong> cu rolul <code>${invitedUser.role}</code>.</p><p><a href="${inviteUrl}">Activează contul</a></p>`,
    });

    const payload: AuditLogEventPayload = {
      actorId: actor.id,
      actorRole: actor.role,
      action: DOMAIN_EVENT.USER_INVITATION_CREATED,
      targetType: 'user',
      targetId: invitedUser.id,
      correlationId,
      metadata: {
        invitedRole: invitedUser.role,
        expiresAt: expiresAt.toISOString(),
      },
      occurredAt: now,
    };
    await this.eventEmitter.emitAsync(DOMAIN_EVENT.AUDIT_LOG_RECORD, payload);

    return {
      user: this.authMapper.toUserResponse(invitedUser),
      expiresAt: expiresAt.toISOString(),
    };
  }
}
