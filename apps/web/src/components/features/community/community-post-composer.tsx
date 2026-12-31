'use client';

import {
  COMMUNITY_POST_KIND,
  COMMUNITY_POST_KINDS,
  CreateCommunityPostRequestSchema,
  type CommunityPostDetailResponse,
  type CommunityPostKind,
  type CreateCommunityPostRequest,
} from '@borsa/shared';
import { Lock, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import {
  Button,
  FormField,
  Input,
  ProblemBanner,
  StatusBanner,
  buttonClassName,
} from '@/components/ui';
import { ApiProblemError, createCommunityPost, fetchMyCommunityPosts } from '@/lib/api';
import {
  DEFAULT_MONTHLY_SMALL_AD_LIMIT,
  countSmallAdsInCurrentBucharestMonth,
} from '@/lib/community/format-community';
import type { CommunityDictionary } from '@/lib/i18n/community-dictionary';
import type { ContentLocale } from '@/lib/i18n/config';
import type { MediaUploaderLabels } from '@/lib/i18n/dashboard-dictionary';
import { cn } from '@/lib/utils/cn';
import { MediaUploader } from '../media';
import {
  problemToFieldErrors,
  zodIssuesToFieldErrors,
  type FieldErrorMap,
} from '../auth/form-errors';

export interface CommunityPostComposerLabels {
  readonly composer: CommunityDictionary['composer'];
  readonly kinds: CommunityDictionary['kinds'];
  readonly kindDescriptions: CommunityDictionary['kindDescriptions'];
}

export interface CommunityPostComposerProps {
  readonly locale: ContentLocale;
  readonly labels: CommunityPostComposerLabels;
  readonly initialKind?: CommunityPostKind | undefined;
  readonly mediaLabels?: MediaUploaderLabels | undefined;
}

export function CommunityPostComposer({
  locale,
  labels,
  initialKind = COMMUNITY_POST_KIND.SMALL_AD,
  mediaLabels,
}: Readonly<CommunityPostComposerProps>): ReactNode {
  const [kind, setKind] = useState<CommunityPostKind>(initialKind);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [priceRonText, setPriceRonText] = useState('');
  const [locationLabel, setLocationLabel] = useState('');
  const [mediaAssetId, setMediaAssetId] = useState<number | null>(null);
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');

  // Memorial family-consent fields (only submitted when kind === 'memorial')
  const [familyContactName, setFamilyContactName] = useState('');
  const [familyRelationship, setFamilyRelationship] = useState('');
  const [familyContactPhone, setFamilyContactPhone] = useState('');
  const [familyNotes, setFamilyNotes] = useState('');
  const [consentConfirmed, setConsentConfirmed] = useState(false);

  const [smallAdsUsedThisMonth, setSmallAdsUsedThisMonth] = useState<number | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrorMap>({});
  const [apiError, setApiError] = useState<ApiProblemError | null>(null);
  const [validationBanner, setValidationBanner] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdPost, setCreatedPost] = useState<CommunityPostDetailResponse | null>(null);

  useEffect(() => {
    let active = true;
    void fetchMyCommunityPosts({ kind: COMMUNITY_POST_KIND.SMALL_AD, page: 1, limit: 50 })
      .then((result) => {
        if (!active) {
          return;
        }
        setSmallAdsUsedThisMonth(countSmallAdsInCurrentBucharestMonth(result.items));
      })
      .catch(() => {
        // Non-blocking: backend remains authoritative for quota enforcement
      });

    return () => {
      active = false;
    };
  }, []);

  const isMemorial = kind === COMMUNITY_POST_KIND.MEMORIAL;
  const isSmallAd = kind === COMMUNITY_POST_KIND.SMALL_AD;
  const quotaReached =
    smallAdsUsedThisMonth !== null && smallAdsUsedThisMonth >= DEFAULT_MONTHLY_SMALL_AD_LIMIT;

  const submitPost = async (submitForReview: boolean): Promise<void> => {
    setFieldErrors({});
    setApiError(null);
    setValidationBanner(null);

    const trimmedPrice = priceRonText.trim();
    const parsedPrice = isSmallAd && trimmedPrice.length > 0 ? Number(trimmedPrice) : undefined;

    const trimmedLocation = locationLabel.trim();
    const trimmedContactName = contactName.trim();
    const trimmedContactPhone = contactPhone.trim();
    const trimmedContactEmail = contactEmail.trim();
    const hasContact =
      trimmedContactName.length > 0 ||
      trimmedContactPhone.length > 0 ||
      trimmedContactEmail.length > 0;

    const candidate: Record<string, unknown> = {
      kind,
      title,
      body,
      submitForReview,
    };

    if (parsedPrice !== undefined) {
      candidate['priceRon'] = parsedPrice;
    }
    if (trimmedLocation.length > 0) {
      candidate['locationLabel'] = trimmedLocation;
    }
    if (mediaAssetId !== null) {
      candidate['mediaAssetId'] = mediaAssetId;
    }
    if (hasContact) {
      candidate['contact'] = {
        ...(trimmedContactName.length > 0 ? { contactName: trimmedContactName } : {}),
        ...(trimmedContactPhone.length > 0 ? { contactPhone: trimmedContactPhone } : {}),
        ...(trimmedContactEmail.length > 0 ? { contactEmail: trimmedContactEmail } : {}),
      };
    }

    if (isMemorial) {
      const trimmedFamilyPhone = familyContactPhone.trim();
      const trimmedFamilyNotes = familyNotes.trim();
      candidate['memorialConsent'] = {
        familyContactName,
        familyRelationship,
        ...(trimmedFamilyPhone.length > 0 ? { familyContactPhone: trimmedFamilyPhone } : {}),
        consentConfirmed,
        ...(trimmedFamilyNotes.length > 0 ? { notes: trimmedFamilyNotes } : {}),
      };
    }

    const parsed = CreateCommunityPostRequestSchema.safeParse(candidate);
    if (!parsed.success) {
      setFieldErrors(zodIssuesToFieldErrors(parsed.error.issues));
      setValidationBanner(labels.composer.validationSummary);
      return;
    }

    setIsSubmitting(true);
    try {
      const saved = await createCommunityPost(parsed.data as CreateCommunityPostRequest);
      setCreatedPost(saved);
      if (saved.kind === COMMUNITY_POST_KIND.SMALL_AD && smallAdsUsedThisMonth !== null) {
        setSmallAdsUsedThisMonth(smallAdsUsedThisMonth + 1);
      }
    } catch (error: unknown) {
      if (error instanceof ApiProblemError) {
        setApiError(error);
        const mapped = problemToFieldErrors(error);
        if (Object.keys(mapped).length > 0) {
          setFieldErrors(mapped);
        }
      } else {
        setValidationBanner(labels.composer.validationSummary);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFormSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    void submitPost(true);
  };

  if (createdPost) {
    const isPending = createdPost.status === 'pending_review';
    return (
      <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/90 p-6 backdrop-blur-xl sm:p-8">
        <StatusBanner
          variant="success"
          message={
            isPending ? labels.composer.createdPendingSuccess : labels.composer.createdDraftSuccess
          }
        />
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href={`/${locale}/account/postari`} className={buttonClassName('primary', 'md')}>
            {labels.composer.viewMyPostsCta}
          </Link>
          <Link href={`/${locale}/comunitate`} className={buttonClassName('outline', 'md')}>
            {labels.composer.backToBoardCta}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleFormSubmit}
      noValidate
      className={cn(
        'space-y-6 rounded-2xl border p-6 backdrop-blur-xl sm:p-8',
        isMemorial
          ? 'border-white/10 bg-[var(--memorial-surface)]/95'
          : 'border-[var(--glass-border)] bg-[var(--bg-surface)]/85',
      )}
    >
      {apiError ? (
        <ProblemBanner
          error={apiError}
          requestIdLabel="Request ID"
          rateLimitPrefix="Retry in"
          rateLimitSecondsSuffix="s"
        />
      ) : null}
      {validationBanner ? <StatusBanner variant="error" message={validationBanner} /> : null}

      {/* Kind selector */}
      <fieldset className="space-y-3">
        <legend className="text-sm font-semibold text-primary">{labels.composer.kindLabel}</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          {COMMUNITY_POST_KINDS.map((option) => {
            const selected = kind === option;
            const optionIsMemorial = option === COMMUNITY_POST_KIND.MEMORIAL;
            return (
              <button
                key={option}
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  setKind(option);
                  setFieldErrors({});
                  setApiError(null);
                  setValidationBanner(null);
                }}
                className={cn(
                  'rounded-xl border p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)] cursor-pointer',
                  selected
                    ? optionIsMemorial
                      ? 'border-slate-400/40 bg-[var(--memorial-surface)] text-slate-100'
                      : 'border-sky-400/50 bg-sky-400/12 text-primary'
                    : 'border-white/10 bg-slate-950/40 text-secondary hover:border-white/20',
                )}
              >
                <div className="text-sm font-semibold">{labels.kinds[option]}</div>
                <p className="mt-1 text-xs text-muted">{labels.kindDescriptions[option]}</p>
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Monthly Small-Ad Quota Indicator */}
      {isSmallAd ? (
        <div
          data-testid="small-ad-quota-card"
          className={cn(
            'rounded-xl border px-4 py-3 text-sm',
            quotaReached
              ? 'border-amber-400/35 bg-amber-500/10 text-amber-100'
              : 'border-sky-400/25 bg-sky-500/10 text-sky-100',
          )}
        >
          <div className="font-semibold">{labels.composer.quotaTitle}</div>
          <p className="mt-1 tabular-nums text-xs text-secondary">
            {labels.composer.quotaSummary
              .replace('{used}', String(smallAdsUsedThisMonth ?? 0))
              .replace('{limit}', String(DEFAULT_MONTHLY_SMALL_AD_LIMIT))}
          </p>
          {quotaReached ? (
            <p className="mt-1.5 text-xs text-amber-200">{labels.composer.quotaReachedHint}</p>
          ) : null}
        </div>
      ) : null}

      {/* Core post fields */}
      <FormField
        label={labels.composer.titleLabel}
        id="community-post-title"
        error={fieldErrors['title']}
        required
      >
        <Input
          id="community-post-title"
          value={title}
          onChange={(event) => {
            setTitle(event.target.value);
          }}
          placeholder={labels.composer.titlePlaceholder}
          maxLength={200}
          hasError={Boolean(fieldErrors['title'])}
        />
      </FormField>

      <FormField
        label={labels.composer.bodyLabel}
        id="community-post-body"
        error={fieldErrors['body']}
        required
      >
        <textarea
          id="community-post-body"
          rows={6}
          maxLength={5000}
          value={body}
          onChange={(event) => {
            setBody(event.target.value);
          }}
          placeholder={labels.composer.bodyPlaceholder}
          className={cn(
            'w-full rounded-xl border bg-slate-950/75 px-3.5 py-2.5 text-sm text-primary placeholder:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]',
            fieldErrors['body'] ? 'border-red-400/60' : 'border-white/15',
          )}
        />
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label={labels.composer.locationLabel}
          id="community-post-location"
          error={fieldErrors['locationLabel']}
        >
          <Input
            id="community-post-location"
            value={locationLabel}
            onChange={(event) => {
              setLocationLabel(event.target.value);
            }}
            placeholder={labels.composer.locationPlaceholder}
            maxLength={160}
            hasError={Boolean(fieldErrors['locationLabel'])}
          />
        </FormField>

        {isSmallAd ? (
          <FormField
            label={labels.composer.priceLabel}
            id="community-post-price"
            error={fieldErrors['priceRon']}
          >
            <Input
              id="community-post-price"
              type="number"
              min={0}
              max={10000000}
              step={1}
              value={priceRonText}
              onChange={(event) => {
                setPriceRonText(event.target.value);
              }}
              placeholder={labels.composer.pricePlaceholder}
              className="tabular-nums"
              hasError={Boolean(fieldErrors['priceRon'])}
            />
          </FormField>
        ) : null}
      </div>

      {/* Memorial Family-Consent Section */}
      {isMemorial ? (
        <section
          aria-labelledby="memorial-consent-heading"
          className="space-y-4 rounded-xl border border-slate-500/25 bg-slate-950/45 p-4 sm:p-5"
        >
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-slate-300" aria-hidden="true" />
            <div>
              <h2 id="memorial-consent-heading" className="text-sm font-semibold text-slate-100">
                {labels.composer.memorialSectionTitle}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-300/85">
                {labels.composer.memorialPrivacyReassurance}
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label={labels.composer.familyContactNameLabel}
              id="memorial-family-contact-name"
              error={fieldErrors['memorialConsent.familyContactName']}
              required
            >
              <Input
                id="memorial-family-contact-name"
                value={familyContactName}
                onChange={(event) => {
                  setFamilyContactName(event.target.value);
                }}
                maxLength={120}
                hasError={Boolean(fieldErrors['memorialConsent.familyContactName'])}
              />
            </FormField>

            <FormField
              label={labels.composer.familyRelationshipLabel}
              id="memorial-family-relationship"
              error={fieldErrors['memorialConsent.familyRelationship']}
              required
            >
              <Input
                id="memorial-family-relationship"
                value={familyRelationship}
                onChange={(event) => {
                  setFamilyRelationship(event.target.value);
                }}
                placeholder={labels.composer.familyRelationshipPlaceholder}
                maxLength={80}
                hasError={Boolean(fieldErrors['memorialConsent.familyRelationship'])}
              />
            </FormField>
          </div>

          <FormField
            label={labels.composer.familyContactPhoneLabel}
            id="memorial-family-phone"
            error={fieldErrors['memorialConsent.familyContactPhone']}
          >
            <Input
              id="memorial-family-phone"
              type="tel"
              value={familyContactPhone}
              onChange={(event) => {
                setFamilyContactPhone(event.target.value);
              }}
              maxLength={32}
              hasError={Boolean(fieldErrors['memorialConsent.familyContactPhone'])}
            />
          </FormField>

          <FormField
            label={labels.composer.familyNotesLabel}
            id="memorial-family-notes"
            error={fieldErrors['memorialConsent.notes']}
          >
            <textarea
              id="memorial-family-notes"
              rows={2}
              maxLength={500}
              value={familyNotes}
              onChange={(event) => {
                setFamilyNotes(event.target.value);
              }}
              className="w-full rounded-xl border border-white/15 bg-slate-950/75 px-3.5 py-2 text-sm text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]"
            />
          </FormField>

          <div>
            <label className="flex items-start gap-2.5 text-sm text-slate-200 cursor-pointer">
              <input
                id="memorial-consent-confirmed"
                type="checkbox"
                checked={consentConfirmed}
                onChange={(event) => {
                  setConsentConfirmed(event.target.checked);
                }}
                className="mt-1 h-4 w-4 rounded border-white/25 bg-slate-950 text-sky-400 focus:ring-[var(--accent-alpine)]"
              />
              <span>{labels.composer.consentConfirmedLabel}</span>
            </label>
            {fieldErrors['memorialConsent.consentConfirmed'] ? (
              <p className="mt-1 text-xs text-red-300">
                {fieldErrors['memorialConsent.consentConfirmed']}
              </p>
            ) : null}
          </div>
        </section>
      ) : null}

      {/* Private contact details (optional) */}
      <section className="space-y-3 rounded-xl border border-white/10 bg-slate-950/35 p-4">
        <div className="flex items-center gap-2 text-sm font-medium text-primary">
          <Lock className="h-4 w-4 text-muted" aria-hidden="true" />
          <span>{labels.composer.contactSectionTitle}</span>
        </div>
        <p className="text-xs text-muted">{labels.composer.contactSectionHint}</p>
        <div className="grid gap-3 sm:grid-cols-3">
          <FormField
            label={labels.composer.contactNameLabel}
            id="community-contact-name"
            error={fieldErrors['contact.contactName']}
          >
            <Input
              id="community-contact-name"
              value={contactName}
              onChange={(event) => {
                setContactName(event.target.value);
              }}
              maxLength={120}
              hasError={Boolean(fieldErrors['contact.contactName'])}
            />
          </FormField>
          <FormField
            label={labels.composer.contactPhoneLabel}
            id="community-contact-phone"
            error={fieldErrors['contact.contactPhone']}
          >
            <Input
              id="community-contact-phone"
              type="tel"
              value={contactPhone}
              onChange={(event) => {
                setContactPhone(event.target.value);
              }}
              maxLength={32}
              hasError={Boolean(fieldErrors['contact.contactPhone'])}
            />
          </FormField>
          <FormField
            label={labels.composer.contactEmailLabel}
            id="community-contact-email"
            error={fieldErrors['contact.contactEmail']}
          >
            <Input
              id="community-contact-email"
              type="email"
              value={contactEmail}
              onChange={(event) => {
                setContactEmail(event.target.value);
              }}
              maxLength={255}
              hasError={Boolean(fieldErrors['contact.contactEmail'])}
            />
          </FormField>
        </div>
      </section>

      {mediaLabels ? (
        <section className="space-y-3 rounded-xl border border-white/10 bg-slate-950/35 p-4">
          <MediaUploader
            labels={mediaLabels}
            value={mediaAssetId}
            disabled={isSubmitting}
            onChange={(nextId) => {
              setMediaAssetId(nextId);
            }}
          />
        </section>
      ) : null}

      <p className="text-xs text-muted">{labels.composer.moderationNotice}</p>

      <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
        <Button
          type="button"
          variant="outline"
          size="md"
          disabled={isSubmitting}
          onClick={() => {
            void submitPost(false);
          }}
        >
          {isSubmitting ? labels.composer.submittingButton : labels.composer.saveDraftButton}
        </Button>
        <Button type="submit" variant="primary" size="md" disabled={isSubmitting}>
          {isSubmitting ? labels.composer.submittingButton : labels.composer.submitReviewButton}
        </Button>
      </div>
    </form>
  );
}
