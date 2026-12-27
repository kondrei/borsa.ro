import type { CommunityPostDetailResponse, CommunityPostPublicResponse } from '@borsa/shared';
import { Injectable } from '@nestjs/common';
import type { CommunityPostEntity } from '../entities/community-post.entity.js';

@Injectable()
export class CommunityPostMapper {
  public toPublicResponse(entity: CommunityPostEntity): CommunityPostPublicResponse {
    const hasContactInfo =
      entity.contactName !== null || entity.contactPhone !== null || entity.contactEmail !== null;

    return {
      id: entity.id,
      kind: entity.kind,
      status: entity.status,
      title: entity.title,
      body: entity.body,
      priceRon: entity.priceRon,
      locationLabel: entity.locationLabel,
      mediaAssetId: entity.mediaAssetId,
      hasContactInfo,
      publishedAt: entity.publishedAt ? entity.publishedAt.toISOString() : null,
      createdAt: entity.createdAt.toISOString(),
      updatedAt: entity.updatedAt.toISOString(),
    };
  }

  public toDetailResponse(entity: CommunityPostEntity): CommunityPostDetailResponse {
    return {
      id: entity.id,
      authorId: entity.authorId,
      kind: entity.kind,
      status: entity.status,
      title: entity.title,
      body: entity.body,
      priceRon: entity.priceRon,
      locationLabel: entity.locationLabel,
      mediaAssetId: entity.mediaAssetId,
      contactName: entity.contactName,
      contactPhone: entity.contactPhone,
      contactEmail: entity.contactEmail,
      memorialConsent: entity.memorialConsent
        ? {
            familyContactName: entity.memorialConsent.familyContactName,
            familyRelationship: entity.memorialConsent.familyRelationship,
            familyContactPhone: entity.memorialConsent.familyContactPhone,
            consentConfirmed: entity.memorialConsent.consentConfirmed,
            notes: entity.memorialConsent.notes,
            recordedAt: entity.memorialConsent.recordedAt,
          }
        : null,
      submittedAt: entity.submittedAt ? entity.submittedAt.toISOString() : null,
      publishedAt: entity.publishedAt ? entity.publishedAt.toISOString() : null,
      version: entity.version,
      createdAt: entity.createdAt.toISOString(),
      updatedAt: entity.updatedAt.toISOString(),
    };
  }
}
