'use client';

import {
  CreatePlaceRequestSchema,
  MEDIA_MIME_TYPE,
  PLACE_CATEGORIES,
  UpdatePlaceRequestSchema,
  type ContentLocale,
  type PlaceCategory,
  type PlaceResponse,
} from '@borsa/shared';
import { ArrowLeft, Crosshair, Save, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Button, FormField, Input, ProblemBanner, StatusBanner } from '@/components/ui';
import {
  ApiProblemError,
  createManagePlace,
  deleteManagePlace,
  getManagePlaceById,
  updateManagePlace,
} from '@/lib/api';
import type { ManagePlaceFormLabels, MediaUploaderLabels } from '@/lib/i18n';
import { slugifyText } from '@/lib/manage/datetime';
import {
  normalizeUnknownError,
  problemToFieldErrors,
  zodIssuesToFieldErrors,
  type FieldErrorMap,
} from '../auth/form-errors';
import { MediaUploader } from '../media';
import { ConfirmDeleteModal } from './confirm-delete-modal';
import { PlaceCoordinatePicker } from './place-coordinate-picker';
import { BORSA_DEFAULT_COORDS } from './place-coordinate-picker-client';

const IMAGE_ONLY_MIMES = [
  MEDIA_MIME_TYPE.JPEG,
  MEDIA_MIME_TYPE.PNG,
  MEDIA_MIME_TYPE.WEBP,
  MEDIA_MIME_TYPE.AVIF,
] as const;

export interface ManagePlaceFormProps {
  readonly locale: ContentLocale;
  readonly mode: 'create' | 'edit';
  readonly placeId?: number | undefined;
  readonly labels: ManagePlaceFormLabels;
  readonly mediaLabels: MediaUploaderLabels;
}

export function ManagePlaceForm({
  locale,
  mode,
  placeId,
  labels,
  mediaLabels,
}: Readonly<ManagePlaceFormProps>): ReactNode {
  const router = useRouter();

  const [place, setPlace] = useState<PlaceResponse | null>(null);
  const [isLoading, setIsLoading] = useState(mode === 'edit');
  const [loadError, setLoadError] = useState<ApiProblemError | null>(null);

  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(mode === 'edit');
  const [category, setCategory] = useState<PlaceCategory>('attraction');
  const [isPublished, setIsPublished] = useState(true);
  const [nameRo, setNameRo] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [nameIt, setNameIt] = useState('');
  const [descriptionRo, setDescriptionRo] = useState('');
  const [descriptionEn, setDescriptionEn] = useState('');
  const [descriptionIt, setDescriptionIt] = useState('');
  const [address, setAddress] = useState('');
  const [elevationMeters, setElevationMeters] = useState('');
  const [latitude, setLatitude] = useState(String(BORSA_DEFAULT_COORDS.latitude));
  const [longitude, setLongitude] = useState(String(BORSA_DEFAULT_COORDS.longitude));
  const [coverMediaId, setCoverMediaId] = useState<number | null>(null);

  const [fieldErrors, setFieldErrors] = useState<FieldErrorMap>({});
  const [actionError, setActionError] = useState<ApiProblemError | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadExisting = useCallback(async (): Promise<void> => {
    if (mode !== 'edit' || placeId === undefined) {
      return;
    }
    setIsLoading(true);
    setLoadError(null);
    try {
      const data = await getManagePlaceById(placeId, locale);
      setPlace(data);
      setSlug(data.slug);
      setCategory(data.category);
      setIsPublished(data.isPublished);
      setNameRo(data.nameRo);
      setNameEn(data.nameEn ?? '');
      setNameIt(data.nameIt ?? '');
      setDescriptionRo(data.descriptionRo ?? '');
      setDescriptionEn(data.descriptionEn ?? '');
      setDescriptionIt(data.descriptionIt ?? '');
      setAddress(data.address ?? '');
      setElevationMeters(data.elevationMeters !== null ? String(data.elevationMeters) : '');
      setLatitude(String(data.latitude));
      setLongitude(String(data.longitude));
      setCoverMediaId(data.coverMediaId);
    } catch (err: unknown) {
      setLoadError(normalizeUnknownError(err, labels.genericError));
    } finally {
      setIsLoading(false);
    }
  }, [labels.genericError, locale, mode, placeId]);

  useEffect(() => {
    void loadExisting();
  }, [loadExisting]);

  const numericLat = Number.isFinite(Number(latitude))
    ? Number(latitude)
    : BORSA_DEFAULT_COORDS.latitude;
  const numericLng = Number.isFinite(Number(longitude))
    ? Number(longitude)
    : BORSA_DEFAULT_COORDS.longitude;

  const handleSubmit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    setFieldErrors({});
    setActionError(null);
    setNotice(null);

    const payload = {
      slug: slug.trim(),
      category,
      nameRo: nameRo.trim(),
      nameEn: nameEn.trim() || null,
      nameIt: nameIt.trim() || null,
      descriptionRo: descriptionRo.trim() || null,
      descriptionEn: descriptionEn.trim() || null,
      descriptionIt: descriptionIt.trim() || null,
      address: address.trim() || null,
      latitude: Number(latitude),
      longitude: Number(longitude),
      elevationMeters: elevationMeters.trim() ? Number.parseInt(elevationMeters.trim(), 10) : null,
      coverMediaId,
      isPublished,
    };

    if (mode === 'create') {
      const parsed = CreatePlaceRequestSchema.safeParse(payload);
      if (!parsed.success) {
        setFieldErrors(zodIssuesToFieldErrors(parsed.error.issues));
        return;
      }
      setIsSaving(true);
      try {
        const created = await createManagePlace(parsed.data);
        setNotice(labels.createdNotice);
        router.push(`/${locale}/dashboard/manage/places/${created.id}`);
      } catch (err: unknown) {
        const problem = normalizeUnknownError(err, labels.genericError);
        setActionError(problem);
        setFieldErrors(problemToFieldErrors(problem));
      } finally {
        setIsSaving(false);
      }
      return;
    }

    if (placeId === undefined) {
      return;
    }

    const parsed = UpdatePlaceRequestSchema.safeParse(payload);
    if (!parsed.success) {
      setFieldErrors(zodIssuesToFieldErrors(parsed.error.issues));
      return;
    }
    setIsSaving(true);
    try {
      const updated = await updateManagePlace(placeId, parsed.data);
      setPlace(updated);
      setNotice(labels.savedNotice);
    } catch (err: unknown) {
      const problem = normalizeUnknownError(err, labels.genericError);
      setActionError(problem);
      setFieldErrors(problemToFieldErrors(problem));
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmDelete = async (): Promise<void> => {
    if (placeId === undefined) {
      return;
    }
    setIsDeleting(true);
    setActionError(null);
    try {
      await deleteManagePlace(placeId);
      router.push(`/${locale}/dashboard/manage/places`);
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

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 p-5 shadow-2xl shadow-black/40 backdrop-blur-xl space-y-1">
        <Link
          href={`/${locale}/dashboard/manage/places`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{labels.backCta}</span>
        </Link>
        <h1 className="font-display text-2xl font-bold text-primary">
          {mode === 'create' ? labels.createTitle : labels.editTitle}
        </h1>
      </div>

      {actionError ? (
        <ProblemBanner error={actionError} requestIdLabel={labels.requestIdLabel} />
      ) : null}
      {notice ? <StatusBanner variant="success" message={notice} /> : null}

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6">
        <section className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 p-5 backdrop-blur-xl space-y-4">
          <h2 className="font-display text-base font-semibold text-primary">
            {labels.detailsSectionTitle}
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FormField id="place-name-ro" label={labels.nameRoLabel} error={fieldErrors['nameRo']}>
              <Input
                id="place-name-ro"
                value={nameRo}
                onChange={(e) => {
                  setNameRo(e.target.value);
                  if (mode === 'create' && !slugTouched) {
                    setSlug(slugifyText(e.target.value));
                  }
                }}
                required
              />
            </FormField>

            <FormField id="place-slug" label={labels.slugLabel} error={fieldErrors['slug']}>
              <Input
                id="place-slug"
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value);
                }}
                required
              />
            </FormField>

            <FormField id="place-name-en" label={labels.nameEnLabel} error={fieldErrors['nameEn']}>
              <Input
                id="place-name-en"
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
              />
            </FormField>

            <FormField id="place-name-it" label={labels.nameItLabel} error={fieldErrors['nameIt']}>
              <Input
                id="place-name-it"
                value={nameIt}
                onChange={(e) => setNameIt(e.target.value)}
              />
            </FormField>

            <FormField
              id="place-category"
              label={labels.categoryLabel}
              error={fieldErrors['category']}
            >
              <select
                id="place-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as PlaceCategory)}
                className="w-full rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/70 px-3 py-2 text-sm text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]"
              >
                {PLACE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {labels.categories[cat]}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField
              id="place-address"
              label={labels.addressLabel}
              error={fieldErrors['address']}
            >
              <Input
                id="place-address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </FormField>

            <FormField
              id="place-elevation"
              label={labels.elevationLabel}
              error={fieldErrors['elevationMeters']}
            >
              <Input
                id="place-elevation"
                inputMode="numeric"
                value={elevationMeters}
                onChange={(e) => setElevationMeters(e.target.value)}
                className="tabular-nums"
              />
            </FormField>

            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-sm text-primary cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                />
                <span>{labels.isPublishedLabel}</span>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4">
            <FormField id="place-desc-ro" label={labels.descriptionRoLabel}>
              <textarea
                id="place-desc-ro"
                rows={3}
                value={descriptionRo}
                onChange={(e) => setDescriptionRo(e.target.value)}
                className="w-full rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/70 px-3 py-2 text-sm text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]"
              />
            </FormField>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <FormField id="place-desc-en" label={labels.descriptionEnLabel}>
                <textarea
                  id="place-desc-en"
                  rows={2}
                  value={descriptionEn}
                  onChange={(e) => setDescriptionEn(e.target.value)}
                  className="w-full rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/70 px-3 py-2 text-sm text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]"
                />
              </FormField>
              <FormField id="place-desc-it" label={labels.descriptionItLabel}>
                <textarea
                  id="place-desc-it"
                  rows={2}
                  value={descriptionIt}
                  onChange={(e) => setDescriptionIt(e.target.value)}
                  className="w-full rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/70 px-3 py-2 text-sm text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]"
                />
              </FormField>
            </div>
          </div>
        </section>

        {/* Interactive Coordinate Picker */}
        <section className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 p-5 backdrop-blur-xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-primary">
                {labels.coordinatesSectionTitle}
              </h2>
              <p className="text-xs text-muted">{labels.coordinatesHint}</p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setLatitude(String(BORSA_DEFAULT_COORDS.latitude));
                setLongitude(String(BORSA_DEFAULT_COORDS.longitude));
              }}
            >
              <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{labels.resetBorsaCenterCta}</span>
            </Button>
          </div>

          <PlaceCoordinatePicker
            latitude={numericLat}
            longitude={numericLng}
            loadingLabel={labels.mapLoadingLabel}
            onChange={(coords) => {
              setLatitude(String(coords.latitude));
              setLongitude(String(coords.longitude));
            }}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              id="place-latitude"
              label={labels.latitudeLabel}
              error={fieldErrors['latitude']}
            >
              <Input
                id="place-latitude"
                inputMode="decimal"
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                required
                className="tabular-nums"
              />
            </FormField>
            <FormField
              id="place-longitude"
              label={labels.longitudeLabel}
              error={fieldErrors['longitude']}
            >
              <Input
                id="place-longitude"
                inputMode="decimal"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                required
                className="tabular-nums"
              />
            </FormField>
          </div>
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

          {mode === 'edit' && place ? (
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
        itemLabel={place?.name}
        labels={labels.confirmDelete}
        isDeleting={isDeleting}
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
