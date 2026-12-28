import { BUSINESS_CLAIM_STATUS } from '@borsa/shared';
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DataSource } from 'typeorm';
import { type AuditLogEventPayload, DOMAIN_EVENT } from '../../common/events/domain-events.js';
import {
  createPaginatedResult,
  type PaginatedResult,
} from '../../common/pagination/paginated-result.js';
import { MEDIA_READ_PORT, type MediaReadPort } from '../../common/ports/media-read.port.js';
import type { AuthenticatedUser } from '../../common/ports/user-read.port.js';
import {
  USER_ROLE_PROMOTION_PORT,
  type UserRolePromotionPort,
} from '../../common/ports/user-role-promotion.port.js';
import { assertBusinessClaimStatusTransition } from './claim-state-machine.js';
import type {
  BusinessClaimResponse,
  CreateBusinessClaimRequest,
  ListBusinessClaimsQuery,
  PaginationQuery,
  ReviewBusinessClaimRequest,
} from './directory.dto.js';
import { DirectoryMapper } from './directory.mapper.js';
import { BusinessClaimRequestRepository } from './repositories/business-claim-request.repository.js';
import { BusinessListingRepository } from './repositories/business-listing.repository.js';

const AUTO_REJECTED_COMPETING_CLAIM_NOTE = 'Listing claimed by another verified owner.';

@Injectable()
export class BusinessClaimsService {
  public constructor(
    private readonly dataSource: DataSource,
    private readonly claimRepository: BusinessClaimRequestRepository,
    private readonly businessListingRepository: BusinessListingRepository,
    private readonly mapper: DirectoryMapper,
    @Inject(MEDIA_READ_PORT) private readonly mediaReadPort: MediaReadPort,
    @Inject(USER_ROLE_PROMOTION_PORT)
    private readonly userRolePromotionPort: UserRolePromotionPort,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  public async create(
    claimant: AuthenticatedUser,
    input: CreateBusinessClaimRequest,
    correlationId: string | null = null,
  ): Promise<BusinessClaimResponse> {
    if (input.evidenceMediaId !== undefined && input.evidenceMediaId !== null) {
      const mediaExists = await this.mediaReadPort.existsById(input.evidenceMediaId);
      if (!mediaExists) {
        throw new BadRequestException('Referenced evidence media asset does not exist.');
      }
    }

    const listing = await this.businessListingRepository.findById(input.businessListingId);
    if (!listing) {
      throw new NotFoundException('Business listing not found.');
    }

    if (listing.ownerId !== null) {
      throw new ConflictException('Business listing is already owned.');
    }

    const hasPending = await this.claimRepository.existsPendingForListingAndUser(
      listing.id,
      claimant.id,
    );
    if (hasPending) {
      throw new ConflictException(
        'You already have a pending claim request for this business listing.',
      );
    }

    const created = await this.claimRepository.createAndSave({
      businessListingId: listing.id,
      claimantUserId: claimant.id,
      evidenceNote: input.evidenceNote,
      evidenceMediaId: input.evidenceMediaId ?? null,
    });

    await this.emitAudit({
      actorId: claimant.id,
      actorRole: claimant.role,
      action: DOMAIN_EVENT.BUSINESS_CLAIM_CREATED,
      targetType: 'business_claim',
      targetId: created.id,
      correlationId,
      metadata: {
        businessListingId: listing.id,
      },
      occurredAt: new Date(),
    });

    return this.mapper.toBusinessClaimResponse(created);
  }

  public async listMine(
    claimant: AuthenticatedUser,
    query: PaginationQuery,
  ): Promise<PaginatedResult<BusinessClaimResponse>> {
    const { items, totalItems } = await this.claimRepository.findByClaimantPaginated(
      claimant.id,
      query,
    );
    const mapped = items.map((claim) => this.mapper.toBusinessClaimResponse(claim));
    return createPaginatedResult(mapped, totalItems, {
      page: query.page,
      limit: query.limit,
    });
  }

  public async listAll(
    query: ListBusinessClaimsQuery,
  ): Promise<PaginatedResult<BusinessClaimResponse>> {
    const { items, totalItems } = await this.claimRepository.findPaginated(query);
    const mapped = items.map((claim) => this.mapper.toBusinessClaimResponse(claim));
    return createPaginatedResult(mapped, totalItems, {
      page: query.page,
      limit: query.limit,
    });
  }

  public async review(
    claimId: number,
    reviewer: AuthenticatedUser,
    input: ReviewBusinessClaimRequest,
    correlationId: string | null = null,
  ): Promise<BusinessClaimResponse> {
    const now = new Date();
    const updated = await this.dataSource.transaction(async (manager) => {
      const claim = await this.claimRepository.findById(claimId, manager);
      if (!claim) {
        throw new NotFoundException('Business claim request not found.');
      }

      assertBusinessClaimStatusTransition(claim.status, input.decision);

      if (input.decision === BUSINESS_CLAIM_STATUS.APPROVED) {
        const listing = await this.businessListingRepository.findByIdForUpdate(
          claim.businessListingId,
          manager,
        );
        if (!listing) {
          throw new NotFoundException('Business listing not found.');
        }

        if (listing.ownerId !== null) {
          throw new ConflictException('Business listing already has an assigned owner.');
        }

        listing.ownerId = claim.claimantUserId;
        listing.isVerified = true;
        await this.businessListingRepository.save(listing, manager);

        await this.userRolePromotionPort.promoteToBusinessOwner(claim.claimantUserId, manager);

        await this.claimRepository.rejectOtherPendingClaims(
          listing.id,
          claim.id,
          reviewer.id,
          now,
          AUTO_REJECTED_COMPETING_CLAIM_NOTE,
          manager,
        );
      }

      claim.status = input.decision;
      claim.reviewedByUserId = reviewer.id;
      claim.reviewedAt = now;
      claim.reviewNote = input.reviewNote ?? null;

      return this.claimRepository.save(claim, manager);
    });

    await this.emitAudit({
      actorId: reviewer.id,
      actorRole: reviewer.role,
      action: DOMAIN_EVENT.BUSINESS_CLAIM_REVIEWED,
      targetType: 'business_claim',
      targetId: updated.id,
      correlationId,
      metadata: {
        businessListingId: updated.businessListingId,
        claimantUserId: updated.claimantUserId,
        decision: input.decision,
        reviewNote: updated.reviewNote,
      },
      occurredAt: now,
    });

    return this.mapper.toBusinessClaimResponse(updated);
  }

  public async withdraw(
    claimId: number,
    actor: AuthenticatedUser,
    correlationId: string | null = null,
  ): Promise<BusinessClaimResponse> {
    const claim = await this.claimRepository.findById(claimId);
    if (!claim) {
      throw new NotFoundException('Business claim request not found.');
    }

    assertBusinessClaimStatusTransition(claim.status, BUSINESS_CLAIM_STATUS.WITHDRAWN);

    claim.status = BUSINESS_CLAIM_STATUS.WITHDRAWN;
    const saved = await this.claimRepository.save(claim);

    await this.emitAudit({
      actorId: actor.id,
      actorRole: actor.role,
      action: DOMAIN_EVENT.BUSINESS_CLAIM_WITHDRAWN,
      targetType: 'business_claim',
      targetId: saved.id,
      correlationId,
      metadata: {
        businessListingId: saved.businessListingId,
      },
      occurredAt: new Date(),
    });

    return this.mapper.toBusinessClaimResponse(saved);
  }

  private async emitAudit(payload: AuditLogEventPayload): Promise<void> {
    await this.eventEmitter.emitAsync(DOMAIN_EVENT.AUDIT_LOG_RECORD, payload);
  }
}
