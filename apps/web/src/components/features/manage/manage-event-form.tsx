'use client';

import {
  CONTENT_LOCALES,
  CreateEventRequestSchema,
  EVENT_CATEGORIES,
  MEDIA_MIME_TYPE,
  UpdateEventRequestSchema,
  type ContentLocale,
  type EventCategory,
  type EventResponse,
  type EventStatus,
  type EventTranslationInput,
  type PlaceResponse,
} from '@borsa/shared';
import { ArrowLeft, ExternalLink, Save, Trash2 } from 'lucide-react';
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
  createManageEvent,
  deleteManageEvent,
  getManageEventById,
  listManagePlaces,
  transitionManageEventStatus,
  updateManageEvent,
} from '@/lib/api';
import type { ManageEventFormLabels, MediaUploaderLabels } from '@/lib/i18n';
import { bucharestInputToIso, isoToBucharestInput, slugifyText } from '@/lib/manage/datetime';
import { getAllowedEventTransitions } from '@/lib/manage/state-machines';
import { cn } from '@/lib/utils/cn';
import {
  normalizeUnknownError,
  problemToFieldErrors,
  zodIssuesToFieldErrors,
  type FieldErrorMap,
} from '../auth/form-errors';
import { MediaUploader } from '../media';
import { ConfirmDeleteModal } from './confirm-delete-modal';

const IMAGE_ONLY_MIMES = [
  MEDIA_MIME_TYPE.JPEG,
  MEDIA_MIME_TYPE.PNG,
  MEDIA_MIME_TYPE.WEBP,
  MEDIA_MIME_TYPE.AVIF,
] as const;

interface EventTranslationDraft {
  title: string;
  summary: string;
  description: string;
  venueNote: string;
}

const EMPTY_EVENT_TRANSLATION: EventTranslationDraft = {
  title: '',
  summary: '',
  description: '',
  venueNote: '',
};

export interface ManageEventFormProps {
  readonly locale: ContentLocale;
  readonly mode: 'create' | 'edit';
  readonly eventId?: number | undefined;
  readonly labels: ManageEventFormLabels;
  readonly mediaLabels: MediaUploaderLabels;
}

export function ManageEventForm({
  locale,
  mode,
  eventId,
  labels,
  mediaLabels,
}: Readonly<ManageEventFormProps>): ReactNode {
  const router = useRouter();

  const [eventItem, setEventItem] = useState<EventResponse | null>(null);
  const [places, setPlaces] = useState<readonly PlaceResponse[]>([]);
  const [isLoading, setIsLoading] = useState(mode === 'edit');
  const [loadError, setLoadError] = useState<ApiProblemError | null>(null);

  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(mode === 'edit');
  const [category, setCategory] = useState<EventCategory>('festival');
  const [startsAtInput, setStartsAtInput] = useState('');
  const [endsAtInput, setEndsAtInput] = useState('');
  const [isAllDay, setIsAllDay] = useState(false);
  const [isFeatured, setIsFeatured] = useState(false);
  const [placeId, setPlaceId] = useState('');
  const [venueName, setVenueName] = useState('');
  const [venueAddress, setVenueAddress] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [ticketUrl, setTicketUrl] = useState('');
  const [coverMediaId, setCoverMediaId] = useState<number | null>(null);

  const [activeLocaleTab, setActiveLocaleTab] = useState<ContentLocale>('ro');
  const [translations, setTranslations] = useState<Record<ContentLocale, EventTranslationDraft>>({
    ro: { ...EMPTY_EVENT_TRANSLATION },
    en: { ...EMPTY_EVENT_TRANSLATION },
    it: { ...EMPTY_EVENT_TRANSLATION },
  });

  const [fieldErrors, setFieldErrors] = useState<FieldErrorMap>({});
  const [actionError, setActionError] = useState<ApiProblemError | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadPlaces = useCallback(async (): Promise<void> => {
    try {
      const res = await listManagePlaces({ page: 1, limit: 100, locale });
      setPlaces(res.items);
    } catch {
      // Non-blocking
    }
  }, [locale]);

  const loadExisting = useCallback(async (): Promise<void> => {
    if (mode !== 'edit' || eventId === undefined) {
      return;
    }
    setIsLoading(true);
    setLoadError(null);
    try {
      const [roItem, enItem, itItem] = await Promise.all([
        getManageEventById(eventId, 'ro'),
        getManageEventById(eventId, 'en').catch(() => null),
        getManageEventById(eventId, 'it').catch(() => null),
      ]);

      setEventItem(roItem);
      setSlug(roItem.slug);
      setCategory(roItem.category);
      setStartsAtInput(isoToBucharestInput(roItem.startsAt));
      setEndsAtInput(isoToBucharestInput(roItem.endsAt));
      setIsAllDay(roItem.isAllDay);
      setIsFeatured(roItem.isFeatured);
      setPlaceId(roItem.placeId !== null ? String(roItem.placeId) : '');
      setVenueName(roItem.venueName ?? '');
      setVenueAddress(roItem.venueAddress ?? '');
      setLatitude(roItem.latitude !== null ? String(roItem.latitude) : '');
      setLongitude(roItem.longitude !== null ? String(roItem.longitude) : '');
      setTicketUrl(roItem.ticketUrl ?? '');
      setCoverMediaId(roItem.coverMediaId);

      const toDraft = (
        item: EventResponse | null,
        targetLocale: ContentLocale,
      ): EventTranslationDraft => {
        if (!item || item.resolvedLocale !== targetLocale) {
          return { ...EMPTY_EVENT_TRANSLATION };
        }
        return {
          title: item.translation.title,
          summary: item.translation.summary ?? '',
          description: item.translation.description,
          venueNote: item.translation.venueNote ?? '',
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
  }, [eventId, labels.genericError, mode]);

  useEffect(() => {
    void loadPlaces();
    void loadExisting();
  }, [loadExisting, loadPlaces]);

  const updateTranslationField = (
    targetLocale: ContentLocale,
    field: keyof EventTranslationDraft,
    value: string,
  ): void => {
    setTranslations((prev) => ({
      ...prev,
      [targetLocale]: {
        ...prev[targetLocale],
        [field]: value,
      },
    }));
    if (mode === 'create' && targetLocale === 'ro' && field === 'title' && !slugTouched) {
      setSlug(slugifyText(value));
    }
  };

  const buildTranslationInputs = (): EventTranslationInput[] => {
    const result: EventTranslationInput[] = [];
    for (const loc of CONTENT_LOCALES) {
      const draft = translations[loc];
      const hasAny = draft.title.trim().length > 0 || draft.description.trim().length > 0;
      if (loc === 'ro' || hasAny) {
        result.push({
          locale: loc,
          title: draft.title.trim(),
          summary: draft.summary.trim() || null,
          description: draft.description.trim(),
          venueNote: draft.venueNote.trim() || null,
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

    const startsAtIso = bucharestInputToIso(startsAtInput);
    const endsAtIso = bucharestInputToIso(endsAtInput);

    if (!startsAtIso || !endsAtIso) {
      setFieldErrors({
        ...(startsAtIso ? {} : { startsAt: 'Invalid start date/time' }),
        ...(endsAtIso ? {} : { endsAt: 'Invalid end date/time' }),
      });
      return;
    }

    const parsedLat = latitude.trim() ? Number(latitude.trim()) : null;
    const parsedLng = longitude.trim() ? Number(longitude.trim()) : null;

    const payload = {
      slug: slug.trim(),
      category,
      startsAt: startsAtIso,
      endsAt: endsAtIso,
      isAllDay,
      isFeatured,
      placeId: placeId.trim() ? Number.parseInt(placeId.trim(), 10) : null,
      venueName: venueName.trim() || null,
      venueAddress: venueAddress.trim() || null,
      latitude: parsedLat,
      longitude: parsedLng,
      ticketUrl: ticketUrl.trim() || null,
      coverMediaId,
      translations: buildTranslationInputs(),
    };

    if (mode === 'create') {
      const parsed = CreateEventRequestSchema.safeParse(payload);
      if (!parsed.success) {
        setFieldErrors(zodIssuesToFieldErrors(parsed.error.issues));
        return;
      }
      setIsSaving(true);
      try {
        const created = await createManageEvent(parsed.data);
        setNotice(labels.createdNotice);
        router.push(`/${locale}/dashboard/manage/events/${created.id}`);
      } catch (err: unknown) {
        const problem = normalizeUnknownError(err, labels.genericError);
        setActionError(problem);
        setFieldErrors(problemToFieldErrors(problem));
      } finally {
        setIsSaving(false);
      }
      return;
    }

    if (eventId === undefined) {
      return;
    }

    const parsed = UpdateEventRequestSchema.safeParse(payload);
    if (!parsed.success) {
      setFieldErrors(zodIssuesToFieldErrors(parsed.error.issues));
      return;
    }
    setIsSaving(true);
    try {
      const updated = await updateManageEvent(eventId, parsed.data);
      setEventItem(updated);
      setNotice(labels.savedNotice);
    } catch (err: unknown) {
      const problem = normalizeUnknownError(err, labels.genericError);
      setActionError(problem);
      setFieldErrors(problemToFieldErrors(problem));
    } finally {
      setIsSaving(false);
    }
  };

  const handleStatusTransition = async (nextStatus: EventStatus): Promise<void> => {
    if (eventId === undefined) {
      return;
    }
    setIsTransitioning(true);
    setActionError(null);
    setNotice(null);
    try {
      const updated = await transitionManageEventStatus(eventId, { status: nextStatus });
      setEventItem(updated);
      setNotice(labels.statusUpdatedNotice);
    } catch (err: unknown) {
      setActionError(normalizeUnknownError(err, labels.genericError));
    } finally {
      setIsTransitioning(false);
    }
  };

  const handleConfirmDelete = async (): Promise<void> => {
    if (eventId === undefined) {
      return;
    }
    setIsDeleting(true);
    setActionError(null);
    try {
      await deleteManageEvent(eventId);
      router.push(`/${locale}/dashboard/manage/events`);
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
  const allowedTransitions = eventItem ? getAllowedEventTransitions(eventItem.status) : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 p-5 shadow-2xl shadow-black/40 backdrop-blur-xl">
        <div className="space-y-1">
          <Link
            href={`/${locale}/dashboard/manage/events`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{labels.backCta}</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold text-primary">
              {mode === 'create' ? labels.createTitle : labels.editTitle}
            </h1>
            {eventItem ? (
              <Badge variant={eventItem.status === 'published' ? 'open' : 'warn'}>
                {labels.statuses[eventItem.status]}
              </Badge>
            ) : null}
          </div>
        </div>
        {eventItem && eventItem.status === 'published' ? (
          <Link
            href={`/${locale}/evenimente/${eventItem.slug}`}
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

      {mode === 'edit' && eventItem ? (
        <section className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 p-5 backdrop-blur-xl space-y-3">
          <h2 className="font-display text-base font-semibold text-primary">
            {labels.statusSectionTitle}
          </h2>
          <p className="text-xs text-secondary">
            {labels.currentStatusLabel}:{' '}
            <span className="font-semibold text-primary">{labels.statuses[eventItem.status]}</span>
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
      ) : null}

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6">
        <section className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 p-5 backdrop-blur-xl space-y-4">
          <div className="space-y-1">
            <h2 className="font-display text-base font-semibold text-primary">
              {labels.scheduleSectionTitle}
            </h2>
            <p className="text-xs text-muted">{labels.scheduleTimezoneHint}</p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FormField id="event-slug" label={labels.slugLabel} error={fieldErrors['slug']}>
              <Input
                id="event-slug"
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value);
                }}
                required
              />
            </FormField>

            <FormField
              id="event-category"
              label={labels.categoryLabel}
              error={fieldErrors['category']}
            >
              <select
                id="event-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as EventCategory)}
                className="w-full rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/70 px-3 py-2 text-sm text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]"
              >
                {EVENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {labels.categories[cat]}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField
              id="event-starts-at"
              label={labels.startsAtLabel}
              error={fieldErrors['startsAt']}
            >
              <Input
                id="event-starts-at"
                type="datetime-local"
                value={startsAtInput}
                onChange={(e) => setStartsAtInput(e.target.value)}
                required
                className="tabular-nums"
              />
            </FormField>

            <FormField id="event-ends-at" label={labels.endsAtLabel} error={fieldErrors['endsAt']}>
              <Input
                id="event-ends-at"
                type="datetime-local"
                value={endsAtInput}
                onChange={(e) => setEndsAtInput(e.target.value)}
                required
                className="tabular-nums"
              />
            </FormField>
          </div>

          <div className="flex flex-wrap gap-5 pt-1">
            <label className="inline-flex items-center gap-2 text-sm text-primary cursor-pointer">
              <input
                type="checkbox"
                checked={isAllDay}
                onChange={(e) => setIsAllDay(e.target.checked)}
              />
              <span>{labels.isAllDayLabel}</span>
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-primary cursor-pointer">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
              />
              <span>{labels.isFeaturedLabel}</span>
            </label>
          </div>
        </section>

        <section className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 p-5 backdrop-blur-xl space-y-4">
          <h2 className="font-display text-base font-semibold text-primary">
            {labels.locationSectionTitle}
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FormField id="event-place" label={labels.placeLabel} error={fieldErrors['placeId']}>
              <select
                id="event-place"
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
              id="event-ticket-url"
              label={labels.ticketUrlLabel}
              error={fieldErrors['ticketUrl']}
            >
              <Input
                id="event-ticket-url"
                type="url"
                value={ticketUrl}
                onChange={(e) => setTicketUrl(e.target.value)}
              />
            </FormField>

            <FormField
              id="event-venue-name"
              label={labels.venueNameLabel}
              error={fieldErrors['venueName']}
            >
              <Input
                id="event-venue-name"
                value={venueName}
                onChange={(e) => setVenueName(e.target.value)}
              />
            </FormField>

            <FormField
              id="event-venue-address"
              label={labels.venueAddressLabel}
              error={fieldErrors['venueAddress']}
            >
              <Input
                id="event-venue-address"
                value={venueAddress}
                onChange={(e) => setVenueAddress(e.target.value)}
              />
            </FormField>

            <FormField
              id="event-latitude"
              label={labels.latitudeLabel}
              error={fieldErrors['latitude']}
            >
              <Input
                id="event-latitude"
                inputMode="decimal"
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                className="tabular-nums"
              />
            </FormField>

            <FormField
              id="event-longitude"
              label={labels.longitudeLabel}
              error={fieldErrors['longitude']}
            >
              <Input
                id="event-longitude"
                inputMode="decimal"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                className="tabular-nums"
              />
            </FormField>
          </div>
        </section>

        <section className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 p-5 backdrop-blur-xl space-y-4">
          <h2 className="font-display text-base font-semibold text-primary">
            {labels.translationsSectionTitle}
          </h2>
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

          <FormField
            id={`event-title-${activeLocaleTab}`}
            label={labels.titleLabel}
            error={fieldErrors['translations']}
          >
            <Input
              id={`event-title-${activeLocaleTab}`}
              value={activeDraft.title}
              onChange={(e) => updateTranslationField(activeLocaleTab, 'title', e.target.value)}
              required={activeLocaleTab === 'ro'}
            />
          </FormField>

          <FormField id={`event-summary-${activeLocaleTab}`} label={labels.summaryLabel}>
            <Input
              id={`event-summary-${activeLocaleTab}`}
              value={activeDraft.summary}
              onChange={(e) => updateTranslationField(activeLocaleTab, 'summary', e.target.value)}
            />
          </FormField>

          <FormField id={`event-description-${activeLocaleTab}`} label={labels.descriptionLabel}>
            <textarea
              id={`event-description-${activeLocaleTab}`}
              rows={6}
              value={activeDraft.description}
              onChange={(e) =>
                updateTranslationField(activeLocaleTab, 'description', e.target.value)
              }
              required={activeLocaleTab === 'ro'}
              className="w-full rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/70 px-3 py-2 text-sm text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]"
            />
          </FormField>

          <FormField id={`event-venue-note-${activeLocaleTab}`} label={labels.venueNoteLabel}>
            <Input
              id={`event-venue-note-${activeLocaleTab}`}
              value={activeDraft.venueNote}
              onChange={(e) => updateTranslationField(activeLocaleTab, 'venueNote', e.target.value)}
            />
          </FormField>
        </section>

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

          {mode === 'edit' && eventItem ? (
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
        itemLabel={eventItem?.translation.title}
        labels={labels.confirmDelete}
        isDeleting={isDeleting}
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
