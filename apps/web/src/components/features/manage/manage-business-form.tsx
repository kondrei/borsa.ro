'use client';

import {
  BUSINESS_TYPES,
  CONTENT_LOCALES,
  CreateBusinessListingRequestSchema,
  EntityIdSchema,
  MEDIA_MIME_TYPE,
  ModerateBusinessListingRequestSchema,
  USER_ROLE,
  UpdateBusinessListingRequestSchema,
  type AuthUserResponse,
  type BusinessListingResponse,
  type BusinessStatus,
  type BusinessTranslationInput,
  type BusinessType,
  type ContentLocale,
  type OpeningHours,
  type PlaceResponse,
  type UserRole,
} from '@borsa/shared';
import { ArrowLeft, ExternalLink, Save, ShieldCheck, Star, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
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
import {
  ApiProblemError,
  createManageBusiness,
  deleteManageBusiness,
  fetchAdminUsers,
  getManageBusinessById,
  listManagePlaces,
  moderateManageBusiness,
  transitionManageBusinessStatus,
  updateManageBusiness,
} from '@/lib/api';
import type {
  ManageBusinessFormLabels,
  MediaUploaderLabels,
  OpeningHoursEditorLabels,
} from '@/lib/i18n';
import { slugifyText } from '@/lib/manage/datetime';
import { getAllowedBusinessTransitions } from '@/lib/manage/state-machines';
import { cn } from '@/lib/utils/cn';
import {
  normalizeUnknownError,
  problemToFieldErrors,
  zodIssuesToFieldErrors,
  type FieldErrorMap,
} from '../auth/form-errors';
import { OpeningHoursEditor } from '../dashboard/opening-hours-editor';
import { MediaUploader } from '../media';
import { ConfirmDeleteModal } from './confirm-delete-modal';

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

export interface ManageBusinessFormProps {
  readonly locale: ContentLocale;
  readonly mode: 'create' | 'edit';
  readonly businessId?: number | undefined;
  readonly currentUserRole: UserRole;
  readonly labels: ManageBusinessFormLabels;
  readonly openingHoursLabels: OpeningHoursEditorLabels;
  readonly mediaLabels: MediaUploaderLabels;
}

export function ManageBusinessForm({
  locale,
  mode,
  businessId,
  currentUserRole,
  labels,
  openingHoursLabels,
  mediaLabels,
}: Readonly<ManageBusinessFormProps>): ReactNode {
  const router = useRouter();
  const isAdmin = currentUserRole === USER_ROLE.ADMIN;

  const [listing, setListing] = useState<BusinessListingResponse | null>(null);
  const [places, setPlaces] = useState<readonly PlaceResponse[]>([]);
  const [isLoading, setIsLoading] = useState(mode === 'edit');
  const [loadError, setLoadError] = useState<ApiProblemError | null>(null);

  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(mode === 'edit');
  const [businessType, setBusinessType] = useState<BusinessType>('accommodation');
  const [placeId, setPlaceId] = useState<string>('');
  const [address, setAddress] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [priceTier, setPriceTier] = useState('');
  const [coverMediaId, setCoverMediaId] = useState<number | null>(null);
  const [openingHours, setOpeningHours] = useState<OpeningHours>({});

  const [activeLocaleTab, setActiveLocaleTab] = useState<ContentLocale>('ro');
  const [translations, setTranslations] = useState<Record<ContentLocale, TranslationDraft>>({
    ro: { ...EMPTY_TRANSLATION },
    en: { ...EMPTY_TRANSLATION },
    it: { ...EMPTY_TRANSLATION },
  });

  // Moderation state
  const [isFeatured, setIsFeatured] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [ownerIdInput, setOwnerIdInput] = useState('');
  const [ownerSearch, setOwnerSearch] = useState('');
  const [ownerCandidates, setOwnerCandidates] = useState<readonly AuthUserResponse[]>([]);

  const [fieldErrors, setFieldErrors] = useState<FieldErrorMap>({});
  const [actionError, setActionError] = useState<ApiProblemError | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isModerating, setIsModerating] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadPlaces = useCallback(async (): Promise<void> => {
    try {
      const result = await listManagePlaces({ page: 1, limit: 100, locale });
      setPlaces(result.items);
    } catch {
      // Non-blocking: place selector remains optional.
    }
  }, [locale]);

  const loadExisting = useCallback(async (): Promise<void> => {
    if (mode !== 'edit' || businessId === undefined) {
      return;
    }
    setIsLoading(true);
    setLoadError(null);
    try {
      const [roItem, enItem, itItem] = await Promise.all([
        getManageBusinessById(businessId, 'ro'),
        getManageBusinessById(businessId, 'en').catch(() => null),
        getManageBusinessById(businessId, 'it').catch(() => null),
      ]);

      setListing(roItem);
      setSlug(roItem.slug);
      setBusinessType(roItem.businessType);
      setPlaceId(roItem.place ? String(roItem.place.id) : '');
      setAddress(roItem.address);
      setLatitude(roItem.latitude !== null ? String(roItem.latitude) : '');
      setLongitude(roItem.longitude !== null ? String(roItem.longitude) : '');
      setPhone(roItem.phone ?? '');
      setEmail(roItem.email ?? '');
      setWebsiteUrl(roItem.websiteUrl ?? '');
      setPriceTier(roItem.priceTier !== null ? String(roItem.priceTier) : '');
      setCoverMediaId(roItem.coverMediaId);
      setOpeningHours(roItem.openingHours ?? {});
      setIsFeatured(roItem.isFeatured);
      setIsVerified(roItem.isVerified);
      setOwnerIdInput(roItem.ownerId !== null ? String(roItem.ownerId) : '');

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
        ro: toDraft(roItem, 'ro'),
        en: toDraft(enItem, 'en'),
        it: toDraft(itItem, 'it'),
      });
    } catch (err: unknown) {
      setLoadError(normalizeUnknownError(err, labels.genericError));
    } finally {
      setIsLoading(false);
    }
  }, [businessId, labels.genericError, mode]);

  useEffect(() => {
    void loadPlaces();
    void loadExisting();
  }, [loadExisting, loadPlaces]);

  useEffect(() => {
    if (!isAdmin || ownerSearch.trim().length < 2) {
      setOwnerCandidates([]);
      return;
    }
    let cancelled = false;
    const handle = window.setTimeout(() => {
      void fetchAdminUsers({ page: 1, limit: 8, search: ownerSearch.trim() })
        .then((res) => {
          if (!cancelled) {
            setOwnerCandidates(res.items);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setOwnerCandidates([]);
          }
        });
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(handle);
    };
  }, [isAdmin, ownerSearch]);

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
    if (mode === 'create' && targetLocale === 'ro' && field === 'name' && !slugTouched) {
      setSlug(slugifyText(value));
    }
  };

  const buildTranslationInputs = (): BusinessTranslationInput[] => {
    const result: BusinessTranslationInput[] = [];
    for (const loc of CONTENT_LOCALES) {
      const draft = translations[loc];
      const hasAny =
        draft.name.trim().length > 0 ||
        draft.description.trim().length > 0 ||
        draft.shortDescription.trim().length > 0;
      if (loc === 'ro' || hasAny) {
        result.push({
          locale: loc,
          name: draft.name.trim(),
          shortDescription: draft.shortDescription.trim() || null,
          description: draft.description.trim(),
          seoTitle: draft.seoTitle.trim() || null,
          seoDescription: draft.seoDescription.trim() || null,
        });
      }
    }
    return result;
  };

  const handleSubmit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    setFieldErrors({});
    setActionError(null);
    setNotice(null);

    const parsedLat = latitude.trim() ? Number(latitude.trim()) : null;
    const parsedLng = longitude.trim() ? Number(longitude.trim()) : null;
    const parsedPlaceId = placeId.trim() ? Number.parseInt(placeId.trim(), 10) : null;
    const parsedPriceTier = priceTier.trim() ? Number.parseInt(priceTier.trim(), 10) : null;
    const parsedOwnerId = ownerIdInput.trim() ? Number.parseInt(ownerIdInput.trim(), 10) : null;

    const basePayload = {
      slug: slug.trim(),
      businessType,
      placeId: parsedPlaceId,
      coverMediaId,
      phone: phone.trim() || null,
      email: email.trim() || null,
      websiteUrl: websiteUrl.trim() || null,
      address: address.trim(),
      latitude: parsedLat,
      longitude: parsedLng,
      openingHours: Object.keys(openingHours).length > 0 ? openingHours : null,
      priceTier: parsedPriceTier,
      translations: buildTranslationInputs(),
    };

    if (mode === 'create') {
      const createCandidate = {
        ...basePayload,
        ownerId: parsedOwnerId,
        isFeatured,
        isVerified,
      };
      const parsed = CreateBusinessListingRequestSchema.safeParse(createCandidate);
      if (!parsed.success) {
        setFieldErrors(zodIssuesToFieldErrors(parsed.error.issues));
        return;
      }

      setIsSaving(true);
      try {
        const created = await createManageBusiness(parsed.data);
        setNotice(labels.createdNotice);
        router.push(`/${locale}/dashboard/manage/businesses/${created.id}`);
      } catch (err: unknown) {
        const problem = normalizeUnknownError(err, labels.genericError);
        setActionError(problem);
        setFieldErrors(problemToFieldErrors(problem));
      } finally {
        setIsSaving(false);
      }
      return;
    }

    if (businessId === undefined) {
      return;
    }

    const parsed = UpdateBusinessListingRequestSchema.safeParse(basePayload);
    if (!parsed.success) {
      setFieldErrors(zodIssuesToFieldErrors(parsed.error.issues));
      return;
    }

    setIsSaving(true);
    try {
      const updated = await updateManageBusiness(businessId, parsed.data);
      setListing(updated);
      setNotice(labels.savedNotice);
    } catch (err: unknown) {
      const problem = normalizeUnknownError(err, labels.genericError);
      setActionError(problem);
      setFieldErrors(problemToFieldErrors(problem));
    } finally {
      setIsSaving(false);
    }
  };

  const handleStatusTransition = async (nextStatus: BusinessStatus): Promise<void> => {
    if (businessId === undefined) {
      return;
    }
    setIsTransitioning(true);
    setActionError(null);
    setNotice(null);
    try {
      const updated = await transitionManageBusinessStatus(businessId, { status: nextStatus });
      setListing(updated);
      setNotice(labels.statusUpdatedNotice);
    } catch (err: unknown) {
      setActionError(normalizeUnknownError(err, labels.genericError));
    } finally {
      setIsTransitioning(false);
    }
  };

  const handleSaveModeration = async (): Promise<void> => {
    if (businessId === undefined) {
      return;
    }
    setActionError(null);
    setNotice(null);

    let resolvedOwnerId: number | null = null;
    if (ownerIdInput.trim().length > 0) {
      const numeric = Number(ownerIdInput.trim());
      const validId = EntityIdSchema.safeParse(numeric);
      if (!validId.success) {
        setFieldErrors({ ownerId: validId.error.issues[0]?.message ?? 'Invalid owner ID' });
        return;
      }
      resolvedOwnerId = validId.data;
    }

    const parsed = ModerateBusinessListingRequestSchema.safeParse({
      isFeatured,
      isVerified,
      ownerId: resolvedOwnerId,
    });
    if (!parsed.success) {
      setFieldErrors(zodIssuesToFieldErrors(parsed.error.issues));
      return;
    }

    setIsModerating(true);
    try {
      const updated = await moderateManageBusiness(businessId, parsed.data);
      setListing(updated);
      setIsFeatured(updated.isFeatured);
      setIsVerified(updated.isVerified);
      setOwnerIdInput(updated.ownerId !== null ? String(updated.ownerId) : '');
      setNotice(labels.moderationUpdatedNotice);
    } catch (err: unknown) {
      setActionError(normalizeUnknownError(err, labels.genericError));
    } finally {
      setIsModerating(false);
    }
  };

  const handleConfirmDelete = async (): Promise<void> => {
    if (businessId === undefined) {
      return;
    }
    setIsDeleting(true);
    setActionError(null);
    try {
      await deleteManageBusiness(businessId);
      router.push(`/${locale}/dashboard/manage/businesses`);
    } catch (err: unknown) {
      setActionError(normalizeUnknownError(err, labels.genericError));
      setConfirmDeleteOpen(false);
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 p-6 text-sm text-secondary backdrop-blur-xl">
        {labels.loading}
      </div>
    );
  }

  if (loadError) {
    return <ProblemBanner error={loadError} requestIdLabel={labels.requestIdLabel} />;
  }

  const activeDraft = translations[activeLocaleTab];
  const activeDraftHasContent =
    activeDraft.name.trim().length > 0 ||
    activeDraft.shortDescription.trim().length > 0 ||
    activeDraft.description.trim().length > 0;
  const isTranslationRequired = activeLocaleTab === 'ro' || activeDraftHasContent;
  const allowedTransitions = listing ? getAllowedBusinessTransitions(listing.status) : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 p-5 shadow-2xl shadow-black/40 backdrop-blur-xl">
        <div className="space-y-1">
          <Link
            href={`/${locale}/dashboard/manage/businesses`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{labels.backCta}</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold text-primary">
              {mode === 'create' ? labels.createTitle : labels.editTitle}
            </h1>
            {listing ? (
              <Badge variant={listing.status === 'published' ? 'open' : 'warn'}>
                {labels.statuses[listing.status]}
              </Badge>
            ) : null}
            {listing?.isFeatured ? (
              <Badge variant="warn">
                <Star className="mr-1 h-3 w-3" aria-hidden="true" />
                {labels.isFeaturedLabel}
              </Badge>
            ) : null}
          </div>
        </div>
        {listing && listing.status === 'published' ? (
          <Link
            href={`/${locale}/firme/${listing.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClassName('outline', 'sm')}
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{labels.viewPublicCta}</span>
          </Link>
        ) : null}
      </div>

      {actionError ? (
        <ProblemBanner error={actionError} requestIdLabel={labels.requestIdLabel} />
      ) : null}
      {notice ? <StatusBanner variant="success" message={notice} /> : null}

      {/* Status & Moderation Controls (Edit mode) */}
      {mode === 'edit' && listing ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <section className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 p-5 backdrop-blur-xl space-y-3">
            <h2 className="font-display text-base font-semibold text-primary">
              {labels.statusSectionTitle}
            </h2>
            <p className="text-xs text-secondary">
              {labels.currentStatusLabel}:{' '}
              <span className="font-semibold text-primary">{labels.statuses[listing.status]}</span>
            </p>
            {allowedTransitions.length === 0 ? (
              <p className="text-xs text-muted">{labels.noTransitionsAvailable}</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {allowedTransitions.map((nextStatus) => (
                  <Button
                    key={nextStatus}
                    type="button"
                    size="sm"
                    variant={nextStatus === 'published' ? 'primary' : 'outline'}
                    disabled={isTransitioning}
                    onClick={() => void handleStatusTransition(nextStatus)}
                  >
                    {labels.statuses[nextStatus]}
                  </Button>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 p-5 backdrop-blur-xl space-y-4">
            <h2 className="font-display text-base font-semibold text-primary">
              {labels.moderationSectionTitle}
            </h2>
            <div className="flex flex-wrap gap-4">
              <label className="inline-flex items-center gap-2 text-sm text-primary cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="h-4 w-4 rounded border-white/20 bg-[var(--bg-canvas)] text-[var(--accent-warm)]"
                />
                <Star className="h-3.5 w-3.5 text-[var(--accent-warm)]" aria-hidden="true" />
                <span>{labels.isFeaturedLabel}</span>
              </label>

              <label className="inline-flex items-center gap-2 text-sm text-primary cursor-pointer">
                <input
                  type="checkbox"
                  checked={isVerified}
                  onChange={(e) => setIsVerified(e.target.checked)}
                  className="h-4 w-4 rounded border-white/20 bg-[var(--bg-canvas)] text-[var(--accent-alpine)]"
                />
                <ShieldCheck
                  className="h-3.5 w-3.5 text-[var(--accent-alpine)]"
                  aria-hidden="true"
                />
                <span>{labels.isVerifiedLabel}</span>
              </label>
            </div>

            <div className="space-y-2">
              <FormField
                id="business-owner-id"
                label={labels.ownerIdLabel}
                error={fieldErrors['ownerId']}
              >
                <div className="flex gap-2">
                  <Input
                    id="business-owner-id"
                    inputMode="numeric"
                    value={ownerIdInput}
                    onChange={(e) => setOwnerIdInput(e.target.value)}
                    placeholder={labels.ownerIdPlaceholder}
                    className="tabular-nums"
                  />
                  {ownerIdInput ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setOwnerIdInput('')}
                    >
                      {labels.ownerSearchClearCta}
                    </Button>
                  ) : null}
                </div>
              </FormField>

              {isAdmin ? (
                <div className="space-y-1.5">
                  <Input
                    type="search"
                    value={ownerSearch}
                    onChange={(e) => setOwnerSearch(e.target.value)}
                    placeholder={labels.ownerSearchPlaceholder}
                  />
                  {ownerSearch.trim().length >= 2 ? (
                    <div className="max-h-36 overflow-y-auto rounded-xl border border-white/10 bg-[var(--bg-canvas)]/80 p-1.5 text-xs">
                      {ownerCandidates.length === 0 ? (
                        <p className="px-2 py-1 text-muted">{labels.ownerSearchEmpty}</p>
                      ) : (
                        ownerCandidates.map((candidate) => (
                          <button
                            key={candidate.id}
                            type="button"
                            onClick={() => {
                              setOwnerIdInput(String(candidate.id));
                              setOwnerSearch('');
                              setOwnerCandidates([]);
                            }}
                            className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-secondary hover:bg-[var(--bg-surface-hover)] hover:text-primary"
                          >
                            <span className="truncate">
                              {candidate.displayName} ({candidate.email})
                            </span>
                            <span className="ml-2 shrink-0 tabular-nums text-muted">
                              #{candidate.id}
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isModerating}
              onClick={() => void handleSaveModeration()}
            >
              {labels.saveModerationCta}
            </Button>
          </section>
        </div>
      ) : null}

      {/* Main Create/Edit Form */}
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6">
        <section className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 p-5 backdrop-blur-xl space-y-4">
          <h2 className="font-display text-base font-semibold text-primary">
            {labels.basicSectionTitle}
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FormField
              id="business-slug"
              label={labels.slugLabel}
              hint={labels.slugAutoHint}
              error={fieldErrors['slug']}
              required
            >
              <Input
                id="business-slug"
                value={slug}
                placeholder={labels.slugPlaceholder}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value);
                }}
                required
              />
            </FormField>

            <FormField
              id="business-type"
              label={labels.businessTypeLabel}
              error={fieldErrors['businessType']}
              required
            >
              <select
                id="business-type"
                value={businessType}
                onChange={(e) => setBusinessType(e.target.value as BusinessType)}
                required
                className="w-full rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/70 px-3 py-2 text-sm text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]"
              >
                {BUSINESS_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {labels.types[type]}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField id="business-place" label={labels.placeLabel} error={fieldErrors['placeId']}>
              <select
                id="business-place"
                value={placeId}
                onChange={(e) => setPlaceId(e.target.value)}
                className="w-full rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/70 px-3 py-2 text-sm text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]"
              >
                <option value="">{labels.placeNoneOption}</option>
                {places.map((place) => (
                  <option key={place.id} value={String(place.id)}>
                    {place.name} (#{place.id})
                  </option>
                ))}
              </select>
            </FormField>

            <FormField
              id="business-address"
              label={labels.addressLabel}
              error={fieldErrors['address']}
              required
            >
              <Input
                id="business-address"
                value={address}
                placeholder={labels.addressPlaceholder}
                onChange={(e) => setAddress(e.target.value)}
                required
              />
            </FormField>

            <FormField
              id="business-lat"
              label={labels.latitudeLabel}
              error={fieldErrors['latitude']}
            >
              <Input
                id="business-lat"
                inputMode="decimal"
                value={latitude}
                placeholder={labels.latitudePlaceholder}
                onChange={(e) => setLatitude(e.target.value)}
                className="tabular-nums"
              />
            </FormField>

            <FormField
              id="business-lng"
              label={labels.longitudeLabel}
              error={fieldErrors['longitude']}
            >
              <Input
                id="business-lng"
                inputMode="decimal"
                value={longitude}
                placeholder={labels.longitudePlaceholder}
                onChange={(e) => setLongitude(e.target.value)}
                className="tabular-nums"
              />
            </FormField>
          </div>
        </section>

        {/* Translations */}
        <section className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 p-5 backdrop-blur-xl space-y-4">
          <div className="space-y-1">
            <h2 className="font-display text-base font-semibold text-primary">
              {labels.translationsSectionTitle}
            </h2>
            <p className="text-xs text-muted">{labels.translationsHint}</p>
          </div>

          <div className="flex flex-wrap gap-2" role="tablist">
            {CONTENT_LOCALES.map((loc) => (
              <button
                key={loc}
                type="button"
                role="tab"
                aria-selected={activeLocaleTab === loc}
                onClick={() => setActiveLocaleTab(loc)}
                className={cn(
                  'rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]',
                  activeLocaleTab === loc
                    ? 'bg-[var(--accent-alpine)] text-[var(--bg-canvas)]'
                    : 'border border-[var(--glass-border)] bg-[var(--bg-canvas)]/50 text-secondary hover:text-primary',
                )}
              >
                {labels.localeTabs[loc]}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4">
            <FormField
              id={`business-name-${activeLocaleTab}`}
              label={labels.nameLabel}
              error={fieldErrors['translations']}
              required={isTranslationRequired}
            >
              <Input
                id={`business-name-${activeLocaleTab}`}
                value={activeDraft.name}
                placeholder={labels.namePlaceholder}
                onChange={(e) => updateTranslationField(activeLocaleTab, 'name', e.target.value)}
                required={isTranslationRequired}
              />
            </FormField>

            <FormField
              id={`business-short-${activeLocaleTab}`}
              label={labels.shortDescriptionLabel}
            >
              <Input
                id={`business-short-${activeLocaleTab}`}
                value={activeDraft.shortDescription}
                placeholder={labels.shortDescriptionPlaceholder}
                onChange={(e) =>
                  updateTranslationField(activeLocaleTab, 'shortDescription', e.target.value)
                }
              />
            </FormField>

            <FormField
              id={`business-desc-${activeLocaleTab}`}
              label={labels.descriptionLabel}
              required={isTranslationRequired}
            >
              <textarea
                id={`business-desc-${activeLocaleTab}`}
                rows={5}
                value={activeDraft.description}
                placeholder={labels.descriptionPlaceholder}
                onChange={(e) =>
                  updateTranslationField(activeLocaleTab, 'description', e.target.value)
                }
                required={isTranslationRequired}
                className="w-full rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/70 px-3 py-2 text-sm text-primary placeholder:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]"
              />
            </FormField>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <FormField id={`business-seo-title-${activeLocaleTab}`} label={labels.seoTitleLabel}>
                <Input
                  id={`business-seo-title-${activeLocaleTab}`}
                  value={activeDraft.seoTitle}
                  placeholder={labels.seoTitlePlaceholder}
                  onChange={(e) =>
                    updateTranslationField(activeLocaleTab, 'seoTitle', e.target.value)
                  }
                />
              </FormField>
              <FormField
                id={`business-seo-desc-${activeLocaleTab}`}
                label={labels.seoDescriptionLabel}
              >
                <Input
                  id={`business-seo-desc-${activeLocaleTab}`}
                  value={activeDraft.seoDescription}
                  placeholder={labels.seoDescriptionPlaceholder}
                  onChange={(e) =>
                    updateTranslationField(activeLocaleTab, 'seoDescription', e.target.value)
                  }
                />
              </FormField>
            </div>
          </div>
        </section>

        {/* Contact & Opening Hours */}
        <section className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 p-5 backdrop-blur-xl space-y-5">
          <h2 className="font-display text-base font-semibold text-primary">
            {labels.contactSectionTitle}
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FormField id="business-phone" label={labels.phoneLabel} error={fieldErrors['phone']}>
              <Input
                id="business-phone"
                value={phone}
                placeholder={labels.phonePlaceholder}
                onChange={(e) => setPhone(e.target.value)}
              />
            </FormField>
            <FormField id="business-email" label={labels.emailLabel} error={fieldErrors['email']}>
              <Input
                id="business-email"
                type="email"
                value={email}
                placeholder={labels.emailPlaceholder}
                onChange={(e) => setEmail(e.target.value)}
              />
            </FormField>
            <FormField
              id="business-website"
              label={labels.websiteLabel}
              error={fieldErrors['websiteUrl']}
            >
              <Input
                id="business-website"
                type="url"
                value={websiteUrl}
                placeholder={labels.websitePlaceholder}
                onChange={(e) => setWebsiteUrl(e.target.value)}
              />
            </FormField>
            <FormField
              id="business-price-tier"
              label={labels.priceTierLabel}
              error={fieldErrors['priceTier']}
            >
              <select
                id="business-price-tier"
                value={priceTier}
                onChange={(e) => setPriceTier(e.target.value)}
                className="w-full rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/70 px-3 py-2 text-sm text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]"
              >
                <option value="">{labels.priceTierNone}</option>
                <option value="1">1 ($)</option>
                <option value="2">2 ($$)</option>
                <option value="3">3 ($$$)</option>
                <option value="4">4 ($$$$)</option>
              </select>
            </FormField>
          </div>

          <OpeningHoursEditor
            value={openingHours}
            onChange={setOpeningHours}
            labels={openingHoursLabels}
          />
        </section>

        {/* Media */}
        <section className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 p-5 backdrop-blur-xl space-y-3">
          <h2 className="font-display text-base font-semibold text-primary">
            {labels.mediaSectionTitle}
          </h2>
          <MediaUploader
            value={coverMediaId}
            onChange={setCoverMediaId}
            allowedMimeTypes={IMAGE_ONLY_MIMES}
            labels={mediaLabels}
          />
        </section>

        {/* Create-mode initial moderation flags */}
        {mode === 'create' ? (
          <section className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 p-5 backdrop-blur-xl space-y-3">
            <h2 className="font-display text-base font-semibold text-primary">
              {labels.moderationSectionTitle}
            </h2>
            <div className="flex flex-wrap gap-4">
              <label className="inline-flex items-center gap-2 text-sm text-primary cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                />
                <span>{labels.isFeaturedLabel}</span>
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-primary cursor-pointer">
                <input
                  type="checkbox"
                  checked={isVerified}
                  onChange={(e) => setIsVerified(e.target.checked)}
                />
                <span>{labels.isVerifiedLabel}</span>
              </label>
            </div>
          </section>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button type="submit" variant="primary" disabled={isSaving}>
            <Save className="h-4 w-4" aria-hidden="true" />
            <span>
              {mode === 'create'
                ? isSaving
                  ? labels.creatingCta
                  : labels.createCta
                : isSaving
                  ? labels.savingCta
                  : labels.saveCta}
            </span>
          </Button>

          {mode === 'edit' && listing ? (
            <Button
              type="button"
              variant="outline"
              className="border-red-500/40 text-red-300 hover:bg-red-500/15"
              onClick={() => setConfirmDeleteOpen(true)}
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>{labels.deleteCta}</span>
            </Button>
          ) : null}
        </div>
      </form>

      <ConfirmDeleteModal
        open={confirmDeleteOpen}
        itemLabel={listing?.translation.name}
        labels={labels.confirmDelete}
        isDeleting={isDeleting}
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
