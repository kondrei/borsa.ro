'use client';

import {
  BUSINESS_TYPES,
  CONTENT_LOCALES,
  MEDIA_MIME_TYPE,
  UpdateBusinessListingRequestSchema,
  type BusinessListingResponse,
  type BusinessTranslationInput,
  type BusinessType,
  type ContentLocale,
  type OpeningHours,
} from '@borsa/shared';
import { ArrowLeft, ExternalLink, Save } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import {
  Badge,
  Button,
  FormField,
  Input,
  ProblemBanner,
  StatusBanner,
  buttonClassName,
} from '@/components/ui';
import { ApiProblemError, fetchOwnerListingById, updateOwnerListing } from '@/lib/api';
import type { MediaUploaderLabels, OpeningHoursEditorLabels, OwnerEditorLabels } from '@/lib/i18n';
import { cn } from '@/lib/utils/cn';
import {
  normalizeUnknownError,
  problemToFieldErrors,
  zodIssuesToFieldErrors,
  type FieldErrorMap,
} from '../auth/form-errors';
import { MediaUploader } from '../media';
import { OpeningHoursEditor } from './opening-hours-editor';

const IMAGE_ONLY_MIMES = [
  MEDIA_MIME_TYPE.JPEG,
  MEDIA_MIME_TYPE.PNG,
  MEDIA_MIME_TYPE.WEBP,
  MEDIA_MIME_TYPE.AVIF,
] as const;

interface TranslationDraft {
  name: string;
  shortDescription: string;
  description: string;
  seoTitle: string;
  seoDescription: string;
}

const EMPTY_TRANSLATION: TranslationDraft = {
  name: '',
  shortDescription: '',
  description: '',
  seoTitle: '',
  seoDescription: '',
};

export interface OwnerListingEditorProps {
  readonly locale: ContentLocale;
  readonly listingId: number;
  readonly labels: OwnerEditorLabels;
  readonly openingHoursLabels: OpeningHoursEditorLabels;
  readonly mediaLabels: MediaUploaderLabels;
}

export function OwnerListingEditor({
  locale,
  listingId,
  labels,
  openingHoursLabels,
  mediaLabels,
}: Readonly<OwnerListingEditorProps>): ReactNode {
  const [listing, setListing] = useState<BusinessListingResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<ApiProblemError | null>(null);

  const [businessType, setBusinessType] = useState<BusinessType>('accommodation');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [priceTier, setPriceTier] = useState<string>('');
  const [coverMediaId, setCoverMediaId] = useState<number | null>(null);
  const [openingHours, setOpeningHours] = useState<OpeningHours>({});

  const [activeLocaleTab, setActiveLocaleTab] = useState<ContentLocale>('ro');
  const [translations, setTranslations] = useState<Record<ContentLocale, TranslationDraft>>({
    ro: { ...EMPTY_TRANSLATION },
    en: { ...EMPTY_TRANSLATION },
    it: { ...EMPTY_TRANSLATION },
  });

  const [fieldErrors, setFieldErrors] = useState<FieldErrorMap>({});
  const [saveError, setSaveError] = useState<ApiProblemError | null>(null);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const loadListing = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const [roListing, enListing, itListing] = await Promise.all([
        fetchOwnerListingById(listingId, 'ro'),
        fetchOwnerListingById(listingId, 'en').catch(() => null),
        fetchOwnerListingById(listingId, 'it').catch(() => null),
      ]);

      setListing(roListing);
      setBusinessType(roListing.businessType);
      setAddress(roListing.address);
      setPhone(roListing.phone ?? '');
      setEmail(roListing.email ?? '');
      setWebsiteUrl(roListing.websiteUrl ?? '');
      setPriceTier(roListing.priceTier ? String(roListing.priceTier) : '');
      setCoverMediaId(roListing.coverMediaId);
      setOpeningHours(roListing.openingHours ?? {});

      const toDraft = (
        item: BusinessListingResponse | null,
        targetLocale: ContentLocale,
      ): TranslationDraft => {
        if (!item || item.resolvedLocale !== targetLocale) {
          return { ...EMPTY_TRANSLATION };
        }
        return {
          name: item.translation.name,
          shortDescription: item.translation.shortDescription ?? '',
          description: item.translation.description,
          seoTitle: item.translation.seoTitle ?? '',
          seoDescription: item.translation.seoDescription ?? '',
        };
      };

      setTranslations({
        ro: toDraft(roListing, 'ro'),
        en: toDraft(enListing, 'en'),
        it: toDraft(itListing, 'it'),
      });
    } catch (err: unknown) {
      setLoadError(normalizeUnknownError(err, labels.genericError));
    } finally {
      setIsLoading(false);
    }
  }, [labels.genericError, listingId]);

  useEffect(() => {
    void loadListing();
  }, [loadListing]);

  const updateTranslationField = (
    targetLocale: ContentLocale,
    field: keyof TranslationDraft,
    value: string,
  ): void => {
    setTranslations((prev) => ({
      ...prev,
      [targetLocale]: {
        ...prev[targetLocale],
        [field]: value,
      },
    }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setFieldErrors({});
    setSaveError(null);
    setSavedSuccess(false);

    const translationInputs: BusinessTranslationInput[] = [];
    for (const loc of CONTENT_LOCALES) {
      const draft = translations[loc];
      const hasContent = draft.name.trim().length > 0 || draft.description.trim().length > 0;
      if (loc === 'ro' || hasContent) {
        translationInputs.push({
          locale: loc,
          name: draft.name.trim(),
          shortDescription: draft.shortDescription.trim() || null,
          description: draft.description.trim(),
          seoTitle: draft.seoTitle.trim() || null,
          seoDescription: draft.seoDescription.trim() || null,
        });
      }
    }

    const parsedPriceTier = priceTier.trim().length > 0 ? Number(priceTier) : null;

    const candidate = {
      businessType,
      address: address.trim(),
      phone: phone.trim() || null,
      email: email.trim() || null,
      websiteUrl: websiteUrl.trim() || null,
      priceTier: parsedPriceTier,
      coverMediaId,
      openingHours,
      translations: translationInputs,
    };

    const parsed = UpdateBusinessListingRequestSchema.safeParse(candidate);
    if (!parsed.success) {
      setFieldErrors(zodIssuesToFieldErrors(parsed.error.issues));
      return;
    }

    setIsSaving(true);
    try {
      const updated = await updateOwnerListing(listingId, parsed.data);
      setListing(updated);
      setSavedSuccess(true);
    } catch (err: unknown) {
      const problem = normalizeUnknownError(err, labels.genericError);
      setSaveError(problem);
      setFieldErrors(problemToFieldErrors(problem));
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)] p-8 text-center text-sm text-muted">
        {labels.loading}
      </div>
    );
  }

  if (loadError && !listing) {
    return (
      <div className="space-y-4">
        <Link
          href={`/${locale}/dashboard/owner`}
          className={buttonClassName('outline', 'sm', 'inline-flex')}
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          {labels.backToListingsCta}
        </Link>
        <ProblemBanner
          error={loadError}
          fallbackMessage={labels.genericError}
          requestIdLabel={labels.requestIdLabel}
        />
      </div>
    );
  }

  const currentTranslation = translations[activeLocaleTab];

  return (
    <form onSubmit={(event) => void handleSubmit(event)} noValidate className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 p-6 backdrop-blur-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href={`/${locale}/dashboard/owner`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-secondary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-md"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            {labels.backToListingsCta}
          </Link>

          {listing && listing.status === 'published' ? (
            <Link
              href={`/${locale}/firme/${listing.slug}`}
              className={buttonClassName('outline', 'sm')}
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              {labels.viewPublicCta}
            </Link>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-display text-2xl font-bold tracking-tight text-primary">
            {listing ? listing.translation.name : labels.title}
          </h1>
          {listing ? (
            <Badge variant={listing.status === 'published' ? 'open' : 'warn'} dot>
              {labels.businessStatuses[listing.status]}
            </Badge>
          ) : null}
          <span className="text-xs font-mono text-muted tabular-nums">#{listingId}</span>
        </div>
      </div>

      {savedSuccess ? <StatusBanner variant="success" message={labels.savedNotice} /> : null}

      <ProblemBanner
        error={saveError}
        fallbackMessage={labels.genericError}
        requestIdLabel={labels.requestIdLabel}
      />

      {/* Core Metadata */}
      <section className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)] p-6 space-y-4">
        <h2 className="font-display text-lg font-semibold text-primary">
          {labels.metadataSectionTitle}
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            id="owner-business-type"
            label={labels.businessTypeLabel}
            error={fieldErrors['businessType']}
          >
            <select
              id="owner-business-type"
              value={businessType}
              disabled={isSaving}
              onChange={(event) => {
                setBusinessType(event.target.value as BusinessType);
              }}
              className="w-full rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              {BUSINESS_TYPES.map((type) => (
                <option key={type} value={type}>
                  {labels.businessTypes[type]}
                </option>
              ))}
            </select>
          </FormField>

          <FormField
            id="owner-price-tier"
            label={labels.priceTierLabel}
            error={fieldErrors['priceTier']}
          >
            <select
              id="owner-price-tier"
              value={priceTier}
              disabled={isSaving}
              onChange={(event) => {
                setPriceTier(event.target.value);
              }}
              className="w-full rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <option value="">{labels.priceTierNone}</option>
              <option value="1">€ (1)</option>
              <option value="2">€€ (2)</option>
              <option value="3">€€€ (3)</option>
              <option value="4">€€€€ (4)</option>
            </select>
          </FormField>

          <div className="sm:col-span-2">
            <FormField
              id="owner-address"
              label={labels.addressLabel}
              error={fieldErrors['address']}
              required
            >
              <Input
                id="owner-address"
                value={address}
                disabled={isSaving}
                onChange={(event) => {
                  setAddress(event.target.value);
                }}
                hasError={Boolean(fieldErrors['address'])}
                required
              />
            </FormField>
          </div>

          <FormField id="owner-phone" label={labels.phoneLabel} error={fieldErrors['phone']}>
            <Input
              id="owner-phone"
              type="tel"
              value={phone}
              disabled={isSaving}
              onChange={(event) => {
                setPhone(event.target.value);
              }}
              hasError={Boolean(fieldErrors['phone'])}
            />
          </FormField>

          <FormField id="owner-email" label={labels.emailLabel} error={fieldErrors['email']}>
            <Input
              id="owner-email"
              type="email"
              value={email}
              disabled={isSaving}
              onChange={(event) => {
                setEmail(event.target.value);
              }}
              hasError={Boolean(fieldErrors['email'])}
            />
          </FormField>

          <div className="sm:col-span-2">
            <FormField
              id="owner-website"
              label={labels.websiteLabel}
              error={fieldErrors['websiteUrl']}
            >
              <Input
                id="owner-website"
                type="url"
                value={websiteUrl}
                disabled={isSaving}
                placeholder="https://..."
                onChange={(event) => {
                  setWebsiteUrl(event.target.value);
                }}
                hasError={Boolean(fieldErrors['websiteUrl'])}
              />
            </FormField>
          </div>
        </div>
      </section>

      {/* Localized Translations */}
      <section className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)] p-6 space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-primary">
            {labels.translationsSectionTitle}
          </h2>
          <p className="mt-1 text-xs text-secondary">{labels.translationsHint}</p>
        </div>

        <div className="flex flex-wrap gap-2" role="tablist">
          {CONTENT_LOCALES.map((loc) => (
            <button
              key={loc}
              type="button"
              role="tab"
              aria-selected={activeLocaleTab === loc}
              onClick={() => {
                setActiveLocaleTab(loc);
              }}
              className={cn(
                'rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400',
                activeLocaleTab === loc
                  ? 'bg-[var(--accent-alpine)] text-[var(--bg-canvas)]'
                  : 'border border-[var(--glass-border)] bg-[var(--bg-canvas)]/60 text-secondary hover:bg-[var(--bg-surface-hover)] hover:text-primary',
              )}
            >
              {labels.localeTabs[loc]}
            </button>
          ))}
        </div>

        <div className="space-y-4">
          <FormField
            id={`owner-tr-name-${activeLocaleTab}`}
            label={labels.nameLabel}
            required={activeLocaleTab === 'ro'}
          >
            <Input
              id={`owner-tr-name-${activeLocaleTab}`}
              value={currentTranslation.name}
              disabled={isSaving}
              onChange={(event) => {
                updateTranslationField(activeLocaleTab, 'name', event.target.value);
              }}
            />
          </FormField>

          <FormField id={`owner-tr-short-${activeLocaleTab}`} label={labels.shortDescriptionLabel}>
            <Input
              id={`owner-tr-short-${activeLocaleTab}`}
              value={currentTranslation.shortDescription}
              disabled={isSaving}
              maxLength={500}
              onChange={(event) => {
                updateTranslationField(activeLocaleTab, 'shortDescription', event.target.value);
              }}
            />
          </FormField>

          <FormField
            id={`owner-tr-desc-${activeLocaleTab}`}
            label={labels.descriptionLabel}
            required={activeLocaleTab === 'ro'}
          >
            <textarea
              id={`owner-tr-desc-${activeLocaleTab}`}
              rows={5}
              value={currentTranslation.description}
              disabled={isSaving}
              onChange={(event) => {
                updateTranslationField(activeLocaleTab, 'description', event.target.value);
              }}
              className="w-full rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-primary placeholder:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            />
          </FormField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField id={`owner-tr-seo-title-${activeLocaleTab}`} label={labels.seoTitleLabel}>
              <Input
                id={`owner-tr-seo-title-${activeLocaleTab}`}
                value={currentTranslation.seoTitle}
                disabled={isSaving}
                maxLength={160}
                onChange={(event) => {
                  updateTranslationField(activeLocaleTab, 'seoTitle', event.target.value);
                }}
              />
            </FormField>

            <FormField
              id={`owner-tr-seo-desc-${activeLocaleTab}`}
              label={labels.seoDescriptionLabel}
            >
              <Input
                id={`owner-tr-seo-desc-${activeLocaleTab}`}
                value={currentTranslation.seoDescription}
                disabled={isSaving}
                maxLength={320}
                onChange={(event) => {
                  updateTranslationField(activeLocaleTab, 'seoDescription', event.target.value);
                }}
              />
            </FormField>
          </div>
        </div>
      </section>

      {/* Structured 7-Day Opening Hours */}
      <section className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)] p-6">
        <OpeningHoursEditor
          labels={openingHoursLabels}
          value={openingHours}
          onChange={setOpeningHours}
          disabled={isSaving}
        />
      </section>

      {/* Direct-to-S3 Cover Photo */}
      <section className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)] p-6 space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-primary">
            {labels.mediaSectionTitle}
          </h2>
          <p className="mt-1 text-xs text-secondary">{labels.mediaSectionHint}</p>
        </div>
        <MediaUploader
          labels={mediaLabels}
          value={coverMediaId}
          allowedMimeTypes={IMAGE_ONLY_MIMES}
          disabled={isSaving}
          onChange={(nextId) => {
            setCoverMediaId(nextId);
          }}
        />
      </section>

      {/* Submit */}
      <div className="flex justify-end">
        <Button type="submit" variant="primary" disabled={isSaving}>
          <Save className="h-4 w-4" aria-hidden="true" />
          {isSaving ? labels.savingCta : labels.saveCta}
        </Button>
      </div>
    </form>
  );
}
