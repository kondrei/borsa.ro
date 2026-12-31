import type { CommunityPostPublicResponse } from '@borsa/shared';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  CommunityKindTabs,
  CommunityPostBody,
  CommunityPostCard,
} from '@/components/features/community';
import { getCommunityDictionary } from '@/lib/i18n';

const roDict = getCommunityDictionary('ro');

const memorialPost: CommunityPostPublicResponse = {
  id: 101,
  kind: 'memorial',
  status: 'published',
  title: 'În memoria lui Ion Popescu',
  body: 'Familia îndurerată anunță cu profund regret trecerea la cele veșnice.',
  priceRon: null,
  locationLabel: 'Borșa Centru',
  mediaAssetId: null,
  hasContactInfo: true,
  publishedAt: '2026-12-29T10:00:00.000Z',
  createdAt: '2026-12-29T09:00:00.000Z',
  updatedAt: '2026-12-29T10:00:00.000Z',
};

const smallAdPost: CommunityPostPublicResponse = {
  id: 102,
  kind: 'small_ad',
  status: 'published',
  title: 'Lemne de foc fag uscat',
  body: 'Ofer lemne de foc tăiate și crăpate cu transport în Borșa.',
  priceRon: 550,
  locationLabel: 'Băile Borșa',
  mediaAssetId: null,
  hasContactInfo: true,
  publishedAt: '2026-12-30T08:00:00.000Z',
  createdAt: '2026-12-30T07:00:00.000Z',
  updatedAt: '2026-12-30T08:00:00.000Z',
};

describe('Community Board, Memorial Dignity & PII Redaction', () => {
  it('renders kind filter tabs with URL-synced links and active aria-current', () => {
    render(
      <CommunityKindTabs
        locale="ro"
        activeKind="memorial"
        labels={{
          all: roDict.tabs.all,
          filterAriaLabel: roDict.tabs.filterAriaLabel,
          kinds: roDict.kinds,
        }}
      />,
    );

    const memorialLink = screen.getByRole('link', { name: roDict.kinds.memorial });
    expect(memorialLink).toHaveAttribute('aria-current', 'page');
    expect(memorialLink).toHaveAttribute('href', '/ro/comunitate?kind=memorial');

    const smallAdLink = screen.getByRole('link', { name: roDict.kinds.small_ad });
    expect(smallAdLink).toHaveAttribute('href', '/ro/comunitate?kind=small_ad');
  });

  it('applies dignified --memorial-surface styling to memorial cards and renders only PII-redacted public fields', () => {
    const { container } = render(
      <>
        <CommunityPostCard
          locale="ro"
          post={memorialPost}
          labels={{
            kinds: roDict.kinds,
            readMore: roDict.card.readMore,
            memorialVerified: roDict.card.memorialVerified,
            publishedLabel: roDict.card.publishedLabel,
          }}
        />
        <CommunityPostCard
          locale="ro"
          post={smallAdPost}
          labels={{
            kinds: roDict.kinds,
            readMore: roDict.card.readMore,
            memorialVerified: roDict.card.memorialVerified,
            publishedLabel: roDict.card.publishedLabel,
          }}
        />
      </>,
    );

    const memorialArticle = container.querySelector('[data-post-kind="memorial"]');
    expect(memorialArticle).not.toBeNull();
    expect(memorialArticle).toHaveAttribute('data-memorial-surface', 'true');
    expect(memorialArticle?.className).toContain('--memorial-surface');
    expect(screen.getByText(roDict.card.memorialVerified)).toBeInTheDocument();

    const smallAdArticle = container.querySelector('[data-post-kind="small_ad"]');
    expect(smallAdArticle).not.toHaveAttribute('data-memorial-surface');
    expect(screen.getByText(/550 RON/)).toBeInTheDocument();

    // Verify no private contact/family PII leaks into public card markup
    expect(container.textContent).not.toContain('familyContactName');
    expect(container.textContent).not.toContain('contactEmail');
  });

  it('renders UGC body safely as plain text without executing HTML', () => {
    const { container } = render(
      <CommunityPostBody body={'Primul paragraf.\n\n<script>alert("xss")</script>Al doilea.'} />,
    );

    expect(container.querySelector('script')).toBeNull();
    expect(screen.getByText(/<script>alert\("xss"\)<\/script>Al doilea\./)).toBeInTheDocument();
  });
});
