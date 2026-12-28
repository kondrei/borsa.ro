import {
  COMMUNITY_POST_KIND,
  COMMUNITY_POST_STATUS,
  type CommunityPostDetailResponse,
  type CommunityPostPublicResponse,
  type CreateCommunityPostRequest,
  type DeleteCommunityPostResponse,
  type ListCommunityPostsQuery,
  type ListMyCommunityPostsQuery,
  type MemorialConsentInput,
  type PaginatedResult,
  type UpdateCommunityPostRequest,
} from '@borsa/shared';
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DataSource } from 'typeorm';
import { type AuditLogEventPayload, DOMAIN_EVENT } from '../../common/events/domain-events.js';
import { createPaginatedResult } from '../../common/pagination/paginated-result.js';
import { MEDIA_READ_PORT, type MediaReadPort } from '../../common/ports/media-read.port.js';
import type { AuthenticatedUser } from '../../common/ports/user-read.port.js';
import { AppConfigService } from '../../core/config/app-config.service.js';
import { assertValidCommunityPostTransition } from './community-post-state-machine.js';
import type { MemorialConsentRecord } from './entities/community-post.entity.js';
import { CommunityPostMapper } from './mappers/community-post.mapper.js';
import { CommunityPostRepository } from './repositories/community-post.repository.js';

const BUCHAREST_TIMEZONE = 'Europe/Bucharest';

function getBucharestYearMonth(now: Date): { readonly year: number; readonly month: number } {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: BUCHAREST_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
  });
  const parts = formatter.formatToParts(now);
  const yearPart = parts.find((part) => part.type === 'year')?.value;
  const monthPart = parts.find((part) => part.type === 'month')?.value;
  return {
    year: Number(yearPart ?? now.getUTCFullYear()),
    month: Number(monthPart ?? now.getUTCMonth() + 1),
  };
}

function getTimezoneOffsetMs(date: Date, timeZone: string): number {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  const parts = formatter.formatToParts(date);
  const valueOf = (type: string): number =>
    Number(parts.find((part) => part.type === type)?.value ?? 0);
  const asUtc = Date.UTC(
    valueOf('year'),
    valueOf('month') - 1,
    valueOf('day'),
    valueOf('hour'),
    valueOf('minute'),
    valueOf('second'),
  );
  return asUtc - date.getTime();
}

function bucharestLocalMidnightToUtc(year: number, month: number, day: number): Date {
  const utcGuess = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
  const offset1 = getTimezoneOffsetMs(utcGuess, BUCHAREST_TIMEZONE);
  const adjusted = new Date(utcGuess.getTime() - offset1);
  const offset2 = getTimezoneOffsetMs(adjusted, BUCHAREST_TIMEZONE);
  return offset1 === offset2 ? adjusted : new Date(utcGuess.getTime() - offset2);
}

export function getBucharestMonthWindow(now: Date): {
  readonly start: Date;
  readonly end: Date;
} {
  const { year, month } = getBucharestYearMonth(now);
  const nextYear = month === 12 ? year + 1 : year;
  const nextMonth = month === 12 ? 1 : month + 1;
  return {
    start: bucharestLocalMidnightToUtc(year, month, 1),
    end: bucharestLocalMidnightToUtc(nextYear, nextMonth, 1),
  };
}

function toMemorialConsentRecord(input: MemorialConsentInput, now: Date): MemorialConsentRecord {
  return {
    familyContactName: input.familyContactName,
    familyRelationship: input.familyRelationship,
    familyContactPhone: input.familyContactPhone ?? null,
    consentConfirmed: input.consentConfirmed,
    notes: input.notes ?? null,
    recordedAt: now.toISOString(),
  };
}

@Injectable()
export class CommunityService {
  public constructor(
    private readonly dataSource: DataSource,
    private readonly communityPostRepository: CommunityPostRepository,
    private readonly communityPostMapper: CommunityPostMapper,
    @Inject(MEDIA_READ_PORT)
    private readonly mediaReadPort: MediaReadPort,
    private readonly appConfigService: AppConfigService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  public async listPublished(
    query: ListCommunityPostsQuery,
  ): Promise<PaginatedResult<CommunityPostPublicResponse>> {
    const { items, total } = await this.communityPostRepository.findPublishedPaginated(query);
    return createPaginatedResult(
      items.map((item) => this.communityPostMapper.toPublicResponse(item)),
      total,
      query,
    );
  }

  public async getPublishedById(id: number): Promise<CommunityPostPublicResponse> {
    const post = await this.communityPostRepository.findPublishedById(id);
    if (!post) {
      throw new NotFoundException('Community post not found.');
    }
    return this.communityPostMapper.toPublicResponse(post);
  }

  public async listMine(
    user: AuthenticatedUser,
    query: ListMyCommunityPostsQuery,
  ): Promise<PaginatedResult<CommunityPostDetailResponse>> {
    const { items, total } = await this.communityPostRepository.findByAuthorPaginated(
      user.id,
      query,
    );
    return createPaginatedResult(
      items.map((item) => this.communityPostMapper.toDetailResponse(item)),
      total,
      query,
    );
  }

  public async getDetailById(id: number): Promise<CommunityPostDetailResponse> {
    const post = await this.communityPostRepository.findById(id);
    if (!post) {
      throw new NotFoundException('Community post not found.');
    }
    return this.communityPostMapper.toDetailResponse(post);
  }

  public async create(
    user: AuthenticatedUser,
    input: CreateCommunityPostRequest,
    correlationId: string | null,
  ): Promise<CommunityPostDetailResponse> {
    const now = new Date();

    if (input.kind === COMMUNITY_POST_KIND.MEMORIAL) {
      if (!input.memorialConsent) {
        throw new BadRequestException('Memorial posts require explicit family consent metadata.');
      }
    } else if (input.memorialConsent) {
      throw new BadRequestException(
        'Memorial consent metadata is only allowed for memorial posts.',
      );
    }

    if (input.mediaAssetId !== undefined && input.mediaAssetId !== null) {
      const mediaExists = await this.mediaReadPort.existsById(input.mediaAssetId);
      if (!mediaExists) {
        throw new NotFoundException('Referenced media asset not found.');
      }
    }

    const status = input.submitForReview
      ? COMMUNITY_POST_STATUS.PENDING_REVIEW
      : COMMUNITY_POST_STATUS.DRAFT;

    const created = await this.dataSource.transaction(async (manager) => {
      if (input.kind === COMMUNITY_POST_KIND.SMALL_AD) {
        await manager
          .createQueryBuilder()
          .select('u.id', 'id')
          .from('users', 'u')
          .where('u.id = :userId', { userId: user.id })
          .setLock('pessimistic_write')
          .getRawOne<{ id: number }>();

        const { start, end } = getBucharestMonthWindow(now);
        const monthlyCount = await this.communityPostRepository.countSmallAdsInWindow(
          user.id,
          start,
          end,
          manager,
        );
        const limit = this.appConfigService.communityMonthlySmallAdLimit;
        if (monthlyCount >= limit) {
          throw new UnprocessableEntityException(
            `Monthly small ad quota (${limit}) exceeded for the current calendar month.`,
          );
        }
      }

      return this.communityPostRepository.createAndSave(
        {
          authorId: user.id,
          kind: input.kind,
          status,
          title: input.title,
          body: input.body,
          priceRon: input.priceRon ?? null,
          locationLabel: input.locationLabel ?? null,
          mediaAssetId: input.mediaAssetId ?? null,
          contactName: input.contact?.contactName ?? null,
          contactPhone: input.contact?.contactPhone ?? null,
          contactEmail: input.contact?.contactEmail ?? null,
          memorialConsent: input.memorialConsent
            ? toMemorialConsentRecord(input.memorialConsent, now)
            : null,
          submittedAt: input.submitForReview ? now : null,
        },
        manager,
      );
    });

    await this.emitAudit({
      actorId: user.id,
      actorRole: user.role,
      action: input.submitForReview
        ? DOMAIN_EVENT.COMMUNITY_POST_SUBMITTED
        : DOMAIN_EVENT.COMMUNITY_POST_CREATED,
      targetType: 'community_post',
      targetId: created.id,
      correlationId,
      metadata: {
        kind: created.kind,
        status: created.status,
      },
      occurredAt: now,
    });

    return this.communityPostMapper.toDetailResponse(created);
  }

  public async update(
    id: number,
    user: AuthenticatedUser,
    input: UpdateCommunityPostRequest,
    correlationId: string | null,
  ): Promise<CommunityPostDetailResponse> {
    const post = await this.communityPostRepository.findById(id);
    if (!post) {
      throw new NotFoundException('Community post not found.');
    }

    if (
      post.status !== COMMUNITY_POST_STATUS.DRAFT &&
      post.status !== COMMUNITY_POST_STATUS.REJECTED
    ) {
      throw new ConflictException(`Community post in status '${post.status}' cannot be edited.`);
    }

    if (input.memorialConsent !== undefined) {
      if (post.kind === COMMUNITY_POST_KIND.MEMORIAL && input.memorialConsent === null) {
        throw new BadRequestException('Memorial posts require explicit family consent metadata.');
      }
      if (post.kind !== COMMUNITY_POST_KIND.MEMORIAL && input.memorialConsent !== null) {
        throw new BadRequestException(
          'Memorial consent metadata is only allowed for memorial posts.',
        );
      }
    }

    if (input.mediaAssetId !== undefined && input.mediaAssetId !== null) {
      const mediaExists = await this.mediaReadPort.existsById(input.mediaAssetId);
      if (!mediaExists) {
        throw new NotFoundException('Referenced media asset not found.');
      }
    }

    const now = new Date();
    if (input.title !== undefined) {
      post.title = input.title;
    }
    if (input.body !== undefined) {
      post.body = input.body;
    }
    if (input.priceRon !== undefined) {
      post.priceRon = input.priceRon;
    }
    if (input.locationLabel !== undefined) {
      post.locationLabel = input.locationLabel;
    }
    if (input.mediaAssetId !== undefined) {
      post.mediaAssetId = input.mediaAssetId;
    }
    if (input.contact !== undefined) {
      post.contactName = input.contact?.contactName ?? null;
      post.contactPhone = input.contact?.contactPhone ?? null;
      post.contactEmail = input.contact?.contactEmail ?? null;
    }
    if (input.memorialConsent !== undefined) {
      post.memorialConsent = input.memorialConsent
        ? toMemorialConsentRecord(input.memorialConsent, now)
        : null;
    }

    const saved = await this.communityPostRepository.save(post);

    await this.emitAudit({
      actorId: user.id,
      actorRole: user.role,
      action: DOMAIN_EVENT.COMMUNITY_POST_UPDATED,
      targetType: 'community_post',
      targetId: saved.id,
      correlationId,
      metadata: { status: saved.status },
      occurredAt: now,
    });

    return this.communityPostMapper.toDetailResponse(saved);
  }

  public async submitForReview(
    id: number,
    user: AuthenticatedUser,
    correlationId: string | null,
  ): Promise<CommunityPostDetailResponse> {
    const post = await this.communityPostRepository.findById(id);
    if (!post) {
      throw new NotFoundException('Community post not found.');
    }

    const previousStatus = post.status;
    assertValidCommunityPostTransition(previousStatus, COMMUNITY_POST_STATUS.PENDING_REVIEW);

    if (post.kind === COMMUNITY_POST_KIND.MEMORIAL && !post.memorialConsent) {
      throw new BadRequestException(
        'Memorial posts require explicit family consent metadata before submission.',
      );
    }

    const now = new Date();
    post.status = COMMUNITY_POST_STATUS.PENDING_REVIEW;
    post.submittedAt = now;
    const saved = await this.communityPostRepository.save(post);

    await this.emitAudit({
      actorId: user.id,
      actorRole: user.role,
      action: DOMAIN_EVENT.COMMUNITY_POST_SUBMITTED,
      targetType: 'community_post',
      targetId: saved.id,
      correlationId,
      metadata: {
        previousStatus,
        nextStatus: saved.status,
      },
      occurredAt: now,
    });

    return this.communityPostMapper.toDetailResponse(saved);
  }

  public async archive(
    id: number,
    user: AuthenticatedUser,
    correlationId: string | null,
  ): Promise<CommunityPostDetailResponse> {
    const post = await this.communityPostRepository.findById(id);
    if (!post) {
      throw new NotFoundException('Community post not found.');
    }

    const previousStatus = post.status;
    assertValidCommunityPostTransition(previousStatus, COMMUNITY_POST_STATUS.ARCHIVED);

    const now = new Date();
    post.status = COMMUNITY_POST_STATUS.ARCHIVED;
    const saved = await this.communityPostRepository.save(post);

    await this.emitAudit({
      actorId: user.id,
      actorRole: user.role,
      action: DOMAIN_EVENT.COMMUNITY_POST_ARCHIVED,
      targetType: 'community_post',
      targetId: saved.id,
      correlationId,
      metadata: {
        previousStatus,
        nextStatus: saved.status,
      },
      occurredAt: now,
    });

    return this.communityPostMapper.toDetailResponse(saved);
  }

  public async deleteById(
    id: number,
    user: AuthenticatedUser,
    correlationId: string | null,
  ): Promise<DeleteCommunityPostResponse> {
    const deleted = await this.communityPostRepository.softDeleteById(id);
    if (!deleted) {
      throw new NotFoundException('Community post not found.');
    }

    await this.emitAudit({
      actorId: user.id,
      actorRole: user.role,
      action: DOMAIN_EVENT.COMMUNITY_POST_DELETED,
      targetType: 'community_post',
      targetId: id,
      correlationId,
      occurredAt: new Date(),
    });

    return { deleted: true, id };
  }

  private async emitAudit(payload: AuditLogEventPayload): Promise<void> {
    await this.eventEmitter.emitAsync(DOMAIN_EVENT.AUDIT_LOG_RECORD, payload);
  }
}
