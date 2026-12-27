import { COMMUNITY_POST_KIND, COMMUNITY_POST_STATUS } from '@borsa/shared';
import { describe, expect, it } from 'vitest';
import type { CommunityPostEntity } from '../../src/modules/community/entities/community-post.entity.js';
import { CommunityPostMapper } from '../../src/modules/community/mappers/community-post.mapper.js';

describe('CommunityPostMapper', () => {
  const mapper = new CommunityPostMapper();

  const sampleEntity = {
    id: 42,
    authorId: 7,
    kind: COMMUNITY_POST_KIND.MEMORIAL,
    status: COMMUNITY_POST_STATUS.PUBLISHED,
    title: 'In memoriam Ion Popescu',
    body: 'Familia anunta cu tristete trecerea in nefiinta.',
    priceRon: null,
    locationLabel: 'Borșa Centru',
    mediaAssetId: null,
    contactName: 'Maria Popescu',
    contactPhone: '+40740111222',
    contactEmail: 'maria.popescu@example.com',
    memorialConsent: {
      familyContactName: 'Maria Popescu',
      familyRelationship: 'fiică',
      familyContactPhone: '+40740111222',
      consentConfirmed: true as const,
      notes: 'Confirmare telefonică',
      recordedAt: '2026-12-27T05:00:00.000Z',
    },
    submittedAt: new Date('2026-12-27T05:00:00.000Z'),
    publishedAt: new Date('2026-12-27T05:15:00.000Z'),
    version: 2,
    createdAt: new Date('2026-12-27T04:55:00.000Z'),
    updatedAt: new Date('2026-12-27T05:15:00.000Z'),
    deletedAt: null,
  } as CommunityPostEntity;

  it('redacts all PII fields in public responses', () => {
    const publicDto = mapper.toPublicResponse(sampleEntity);

    expect(publicDto).toEqual({
      id: 42,
      kind: COMMUNITY_POST_KIND.MEMORIAL,
      status: COMMUNITY_POST_STATUS.PUBLISHED,
      title: 'In memoriam Ion Popescu',
      body: 'Familia anunta cu tristete trecerea in nefiinta.',
      priceRon: null,
      locationLabel: 'Borșa Centru',
      mediaAssetId: null,
      hasContactInfo: true,
      publishedAt: '2026-12-27T05:15:00.000Z',
      createdAt: '2026-12-27T04:55:00.000Z',
      updatedAt: '2026-12-27T05:15:00.000Z',
    });

    const record = publicDto as Record<string, unknown>;
    expect(record['contactName']).toBeUndefined();
    expect(record['contactPhone']).toBeUndefined();
    expect(record['contactEmail']).toBeUndefined();
    expect(record['memorialConsent']).toBeUndefined();
    expect(record['authorId']).toBeUndefined();
  });

  it('exposes full details including memorial consent for owner/moderator responses', () => {
    const detailDto = mapper.toDetailResponse(sampleEntity);

    expect(detailDto.authorId).toBe(7);
    expect(detailDto.contactName).toBe('Maria Popescu');
    expect(detailDto.contactPhone).toBe('+40740111222');
    expect(detailDto.contactEmail).toBe('maria.popescu@example.com');
    expect(detailDto.memorialConsent?.familyContactName).toBe('Maria Popescu');
    expect(detailDto.version).toBe(2);
  });
});
