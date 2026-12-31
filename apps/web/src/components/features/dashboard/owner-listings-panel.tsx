'use client';

import type { BusinessClaimResponse, BusinessListingResponse } from '@borsa/shared';
import { BadgeCheck, Building2, ExternalLink, Pencil, RefreshCw, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Badge, Button, ProblemBanner, buttonClassName } from '@/components/ui';
import { ApiProblemError, fetchMyBusinessClaims, fetchOwnerListings } from '@/lib/api';
import type { ContentLocale, OwnerDashboardLabels } from '@/lib/i18n';
import { cn } from '@/lib/utils/cn';
import { normalizeUnknownError } from '../auth/form-errors';

export interface OwnerListingsPanelProps {
  readonly locale: ContentLocale;
  readonly labels: OwnerDashboardLabels;
}

function formatDate(iso: string | null, locale: ContentLocale): string {
  if (!iso) {
    return '—';
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  const tag = locale === 'ro' ? 'ro-RO' : locale === 'it' ? 'it-IT' : 'en-GB';
  return new Intl.DateTimeFormat(tag, {
    timeZone: 'Europe/Bucharest',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function OwnerListingsPanel({
  locale,
  labels,
}: Readonly<OwnerListingsPanelProps>): ReactNode {
  const [listings, setListings] = useState<readonly BusinessListingResponse[]>([]);
  const [claims, setClaims] = useState<readonly BusinessClaimResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<ApiProblemError | null>(null);

  const loadData = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    setError(null);
    try {
      const [listingsResult, claimsResult] = await Promise.all([
        fetchOwnerListings(locale),
        fetchMyBusinessClaims(1, 20),
      ]);
      setListings(listingsResult.items);
      setClaims(claimsResult.items);
    } catch (err: unknown) {
      setError(normalizeUnknownError(err, labels.genericError));
    } finally {
      setIsLoading(false);
    }
  }, [labels.genericError, locale]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const statusBadgeVariant = (status: BusinessListingResponse['status']) => {
    if (status === 'published') return 'open';
    if (status === 'draft') return 'warn';
    if (status === 'suspended') return 'closed';
    return 'neutral';
  };

  const claimBadgeVariant = (status: BusinessClaimResponse['status']) => {
    if (status === 'approved') return 'open';
    if (status === 'pending') return 'warn';
    if (status === 'rejected') return 'closed';
    return 'neutral';
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 p-6 backdrop-blur-xl">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-primary">
              {labels.title}
            </h1>
            <p className="mt-1 text-sm text-secondary">{labels.subtitle}</p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isLoading}
            onClick={() => {
              void loadData();
            }}
          >
            <RefreshCw
              className={cn('h-3.5 w-3.5', isLoading ? 'animate-spin' : undefined)}
              aria-hidden="true"
            />
            {labels.refreshCta}
          </Button>
        </div>
      </div>

      <ProblemBanner
        error={error}
        fallbackMessage={labels.genericError}
        requestIdLabel={labels.requestIdLabel}
      />

      {/* Managed Listings */}
      <section className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)] p-6 space-y-4">
        <h2 className="font-display text-lg font-semibold text-primary">
          {labels.listingsSectionTitle}
        </h2>

        {isLoading ? (
          <p className="py-8 text-center text-sm text-muted">{labels.loading}</p>
        ) : listings.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--glass-border)] bg-[var(--bg-canvas)]/50 p-8 text-center space-y-3">
            <Building2 className="mx-auto h-8 w-8 text-muted" aria-hidden="true" />
            <p className="text-sm text-secondary">{labels.emptyListings}</p>
            <Link
              href={`/${locale}/firme`}
              className={buttonClassName('outline', 'sm', 'inline-flex')}
            >
              {labels.browseDirectoryCta}
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {listings.map((listing) => (
              <article
                key={listing.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/65 p-5 transition-colors hover:bg-[var(--bg-surface-hover)]/60"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={statusBadgeVariant(listing.status)} dot>
                      {labels.businessStatuses[listing.status]}
                    </Badge>
                    <Badge variant="neutral">{labels.businessTypes[listing.businessType]}</Badge>
                    {listing.isFeatured ? (
                      <Badge variant="alpine">
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        {labels.featuredBadge}
                      </Badge>
                    ) : null}
                    {listing.isVerified ? (
                      <Badge variant="open">
                        <BadgeCheck className="h-3 w-3" aria-hidden="true" />
                        {labels.verifiedBadge}
                      </Badge>
                    ) : null}
                  </div>

                  <h3 className="font-display text-lg font-semibold text-primary">
                    {listing.translation.name}
                  </h3>
                  <p className="text-xs text-secondary">{listing.address}</p>
                  <p className="text-xs font-mono text-muted tabular-nums">
                    ID #{listing.id} · /{listing.slug}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-white/8 pt-3">
                  <Link
                    href={`/${locale}/dashboard/owner/${listing.id}`}
                    className={buttonClassName('primary', 'sm')}
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    {labels.editCta}
                  </Link>
                  {listing.status === 'published' ? (
                    <Link
                      href={`/${locale}/firme/${listing.slug}`}
                      className={buttonClassName('outline', 'sm')}
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      {labels.viewPublicCta}
                    </Link>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Own Claims */}
      <section className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)] p-6 space-y-4">
        <h2 className="font-display text-lg font-semibold text-primary">
          {labels.claimsSectionTitle}
        </h2>

        {!isLoading && claims.length === 0 ? (
          <p className="text-sm text-muted">{labels.emptyClaims}</p>
        ) : (
          <ul className="space-y-3">
            {claims.map((claim) => (
              <li
                key={claim.id}
                className="rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/55 p-4 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-primary tabular-nums">
                    {labels.listingIdPrefix}
                    {claim.businessListingId}
                  </span>
                  <Badge variant={claimBadgeVariant(claim.status)} dot>
                    {labels.claimStatuses[claim.status]}
                  </Badge>
                </div>
                <p className="text-xs text-secondary">{claim.evidenceNote}</p>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted tabular-nums">
                  <span>
                    {labels.submittedAtLabel}: {formatDate(claim.createdAt, locale)}
                  </span>
                  {claim.reviewedAt ? (
                    <span>
                      {labels.reviewedAtLabel}: {formatDate(claim.reviewedAt, locale)}
                    </span>
                  ) : null}
                </div>
                {claim.reviewNote ? (
                  <p className="rounded-lg bg-white/5 px-3 py-2 text-xs text-secondary">
                    <span className="font-semibold text-primary">{labels.reviewNoteLabel}: </span>
                    {claim.reviewNote}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
