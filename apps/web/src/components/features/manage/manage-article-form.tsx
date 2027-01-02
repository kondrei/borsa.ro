'use client';

import {
  CONTENT_LOCALES,
  CreateArticleRequestSchema,
  MEDIA_MIME_TYPE,
  UpdateArticleRequestSchema,
  type ArticleResponse,
  type ArticleStatus,
  type ArticleTranslationInput,
  type CategoryResponse,
  type ContentLocale,
  type TagResponse,
} from '@borsa/shared';
import { ArrowLeft, Eye, ExternalLink, Info, Pencil, Save, Trash2 } from 'lucide-react';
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
  createManageArticle,
  deleteManageArticle,
  getManageArticleById,
  listManageCategories,
  listManageTags,
  transitionManageArticleStatus,
  updateManageArticle,
} from '@/lib/api';
import type { ManageArticleFormLabels, MediaUploaderLabels } from '@/lib/i18n';
import { slugifyText } from '@/lib/manage/datetime';
import { getAllowedArticleTransitions } from '@/lib/manage/state-machines';
import { cn } from '@/lib/utils/cn';
import {
  normalizeUnknownError,
  problemToFieldErrors,
  zodIssuesToFieldErrors,
  type FieldErrorMap,
} from '../auth/form-errors';
import { ArticleBody } from '../content/article-body';
import { MediaUploader } from '../media';
import { ConfirmDeleteModal } from './confirm-delete-modal';

const IMAGE_ONLY_MIMES = [
  MEDIA_MIME_TYPE.JPEG,
  MEDIA_MIME_TYPE.PNG,
  MEDIA_MIME_TYPE.WEBP,
  MEDIA_MIME_TYPE.AVIF,
] as const;

interface ArticleTranslationDraft {
  title: string;
  excerpt: string;
  body: string;
  seoTitle: string;
  seoDescription: string;
}

const EMPTY_ARTICLE_TRANSLATION: ArticleTranslationDraft = {
  title: '',
  excerpt: '',
  body: '',
  seoTitle: '',
  seoDescription: '',
};

export interface ManageArticleFormProps {
  readonly locale: ContentLocale;
  readonly mode: 'create' | 'edit';
  readonly articleId?: number | undefined;
  readonly labels: ManageArticleFormLabels;
  readonly mediaLabels: MediaUploaderLabels;
}

export function ManageArticleForm({
  locale,
  mode,
  articleId,
  labels,
  mediaLabels,
}: Readonly<ManageArticleFormProps>): ReactNode {
  const router = useRouter();

  const [article, setArticle] = useState<ArticleResponse | null>(null);
  const [categories, setCategories] = useState<readonly CategoryResponse[]>([]);
  const [tags, setTags] = useState<readonly TagResponse[]>([]);
  const [isLoading, setIsLoading] = useState(mode === 'edit');
  const [loadError, setLoadError] = useState<ApiProblemError | null>(null);

  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(mode === 'edit');
  const [categoryId, setCategoryId] = useState('');
  const [selectedTagIds, setSelectedTagIds] = useState<readonly number[]>([]);
  const [coverMediaId, setCoverMediaId] = useState<number | null>(null);

  const [activeLocaleTab, setActiveLocaleTab] = useState<ContentLocale>('ro');
  const [previewMode, setPreviewMode] = useState(false);
  const [translations, setTranslations] = useState<Record<ContentLocale, ArticleTranslationDraft>>({
    ro: { ...EMPTY_ARTICLE_TRANSLATION },
    en: { ...EMPTY_ARTICLE_TRANSLATION },
    it: { ...EMPTY_ARTICLE_TRANSLATION },
  });

  const [fieldErrors, setFieldErrors] = useState<FieldErrorMap>({});
  const [actionError, setActionError] = useState<ApiProblemError | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadTaxonomies = useCallback(async (): Promise<void> => {
    try {
      const [catRes, tagRes] = await Promise.all([listManageCategories(), listManageTags()]);
      setCategories(catRes.items);
      setTags(tagRes.items);
    } catch {
      // Non-blocking
    }
  }, []);

  const loadExisting = useCallback(async (): Promise<void> => {
    if (mode !== 'edit' || articleId === undefined) {
      return;
    }
    setIsLoading(true);
    setLoadError(null);
    try {
      const [roItem, enItem, itItem] = await Promise.all([
        getManageArticleById(articleId, 'ro'),
        getManageArticleById(articleId, 'en').catch(() => null),
        getManageArticleById(articleId, 'it').catch(() => null),
      ]);

      setArticle(roItem);
      setSlug(roItem.slug);
      setCategoryId(roItem.category ? String(roItem.category.id) : '');
      setSelectedTagIds(roItem.tags.map((t) => t.id));
      setCoverMediaId(roItem.coverMediaId);

      const toDraft = (
        item: ArticleResponse | null,
        targetLocale: ContentLocale,
      ): ArticleTranslationDraft => {
        if (!item || item.resolvedLocale !== targetLocale) {
          return { ...EMPTY_ARTICLE_TRANSLATION };
        }
        return {
          title: item.translation.title,
          excerpt: item.translation.excerpt ?? '',
          body: item.translation.body,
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
  }, [articleId, labels.genericError, mode]);

  useEffect(() => {
    void loadTaxonomies();
    void loadExisting();
  }, [loadExisting, loadTaxonomies]);

  const updateTranslationField = (
    targetLocale: ContentLocale,
    field: keyof ArticleTranslationDraft,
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

  const toggleTag = (tagId: number): void => {
    setSelectedTagIds((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId],
    );
  };

  const buildTranslationInputs = (): ArticleTranslationInput[] => {
    const result: ArticleTranslationInput[] = [];
    for (const loc of CONTENT_LOCALES) {
      const draft = translations[loc];
      const hasAny = draft.title.trim().length > 0 || draft.body.trim().length > 0;
      if (loc === 'ro' || hasAny) {
        result.push({
          locale: loc,
          title: draft.title.trim(),
          excerpt: draft.excerpt.trim() || null,
          body: draft.body.trim(),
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

    const payload = {
      slug: slug.trim(),
      categoryId: categoryId.trim() ? Number.parseInt(categoryId.trim(), 10) : null,
      coverMediaId,
      tagIds: [...selectedTagIds],
      translations: buildTranslationInputs(),
    };

    if (mode === 'create') {
      const parsed = CreateArticleRequestSchema.safeParse(payload);
      if (!parsed.success) {
        setFieldErrors(zodIssuesToFieldErrors(parsed.error.issues));
        return;
      }
      setIsSaving(true);
      try {
        const created = await createManageArticle(parsed.data);
        setNotice(labels.createdNotice);
        router.push(`/${locale}/dashboard/manage/articles/${created.id}`);
      } catch (err: unknown) {
        const problem = normalizeUnknownError(err, labels.genericError);
        setActionError(problem);
        setFieldErrors(problemToFieldErrors(problem));
      } finally {
        setIsSaving(false);
      }
      return;
    }

    if (articleId === undefined) {
      return;
    }

    const parsed = UpdateArticleRequestSchema.safeParse(payload);
    if (!parsed.success) {
      setFieldErrors(zodIssuesToFieldErrors(parsed.error.issues));
      return;
    }
    setIsSaving(true);
    try {
      const updated = await updateManageArticle(articleId, parsed.data);
      setArticle(updated);
      setNotice(labels.savedNotice);
    } catch (err: unknown) {
      const problem = normalizeUnknownError(err, labels.genericError);
      setActionError(problem);
      setFieldErrors(problemToFieldErrors(problem));
    } finally {
      setIsSaving(false);
    }
  };

  const handleStatusTransition = async (nextStatus: ArticleStatus): Promise<void> => {
    if (articleId === undefined) {
      return;
    }
    setIsTransitioning(true);
    setActionError(null);
    setNotice(null);
    try {
      const updated = await transitionManageArticleStatus(articleId, { status: nextStatus });
      setArticle(updated);
      setNotice(labels.statusUpdatedNotice);
    } catch (err: unknown) {
      setActionError(normalizeUnknownError(err, labels.genericError));
    } finally {
      setIsTransitioning(false);
    }
  };

  const handleConfirmDelete = async (): Promise<void> => {
    if (articleId === undefined) {
      return;
    }
    setIsDeleting(true);
    setActionError(null);
    try {
      await deleteManageArticle(articleId);
      router.push(`/${locale}/dashboard/manage/articles`);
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
  const allowedTransitions = article ? getAllowedArticleTransitions(article.status) : [];
  const slugChangedOnPublished =
    mode === 'edit' && article?.status === 'published' && slug.trim() !== article.slug;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 p-5 shadow-2xl shadow-black/40 backdrop-blur-xl">
        <div className="space-y-1">
          <Link
            href={`/${locale}/dashboard/manage/articles`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{labels.backCta}</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold text-primary">
              {mode === 'create' ? labels.createTitle : labels.editTitle}
            </h1>
            {article ? (
              <Badge variant={article.status === 'published' ? 'open' : 'warn'}>
                {labels.statuses[article.status]}
              </Badge>
            ) : null}
          </div>
        </div>
        {article && article.status === 'published' ? (
          <Link
            href={`/${locale}/ghid/${article.slug}`}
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

      {mode === 'edit' && article ? (
        <section className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 p-5 backdrop-blur-xl space-y-3">
          <h2 className="font-display text-base font-semibold text-primary">
            {labels.statusSectionTitle}
          </h2>
          <p className="text-xs text-secondary">
            {labels.currentStatusLabel}:{' '}
            <span className="font-semibold text-primary">{labels.statuses[article.status]}</span>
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
          <h2 className="font-display text-base font-semibold text-primary">
            {labels.metaSectionTitle}
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FormField id="article-slug" label={labels.slugLabel} error={fieldErrors['slug']}>
              <Input
                id="article-slug"
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value);
                }}
                required
              />
            </FormField>

            <FormField
              id="article-category"
              label={labels.categoryLabel}
              error={fieldErrors['categoryId']}
            >
              <select
                id="article-category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/70 px-3 py-2 text-sm text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]"
              >
                <option value="">{labels.categoryNoneOption}</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={String(cat.id)}>
                    {cat.nameRo}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          {slugChangedOnPublished ? (
            <div className="flex items-start gap-2 rounded-xl border border-amber-400/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
              <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{labels.slugRedirectNotice}</span>
            </div>
          ) : null}

          <div className="space-y-2">
            <p className="text-xs font-medium text-secondary">{labels.tagsLabel}</p>
            {tags.length === 0 ? (
              <p className="text-xs text-muted">{labels.noTagsAvailable}</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {tags.map((tag) => {
                  const selected = selectedTagIds.includes(tag.id);
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => toggleTag(tag.id)}
                      aria-pressed={selected}
                      className={cn(
                        'rounded-full px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]',
                        selected
                          ? 'bg-[var(--accent-alpine)] text-[var(--bg-canvas)] font-semibold'
                          : 'border border-[var(--glass-border)] bg-[var(--bg-canvas)]/60 text-secondary hover:text-primary',
                      )}
                    >
                      #{tag.name}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Translations + Safe Live Preview */}
        <section className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 p-5 backdrop-blur-xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-base font-semibold text-primary">
              {labels.translationsSectionTitle}
            </h2>
            <div className="flex items-center gap-1.5 rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/60 p-1">
              <button
                type="button"
                onClick={() => setPreviewMode(false)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                  !previewMode
                    ? 'bg-[var(--accent-alpine)] text-[var(--bg-canvas)]'
                    : 'text-secondary hover:text-primary',
                )}
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{labels.editModeTab}</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode(true)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                  previewMode
                    ? 'bg-[var(--accent-alpine)] text-[var(--bg-canvas)]'
                    : 'text-secondary hover:text-primary',
                )}
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{labels.previewModeTab}</span>
              </button>
            </div>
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

          <FormField
            id={`article-title-${activeLocaleTab}`}
            label={labels.titleLabel}
            error={fieldErrors['translations']}
          >
            <Input
              id={`article-title-${activeLocaleTab}`}
              value={activeDraft.title}
              onChange={(e) => updateTranslationField(activeLocaleTab, 'title', e.target.value)}
              required={activeLocaleTab === 'ro'}
            />
          </FormField>

          <FormField id={`article-excerpt-${activeLocaleTab}`} label={labels.excerptLabel}>
            <textarea
              id={`article-excerpt-${activeLocaleTab}`}
              rows={2}
              value={activeDraft.excerpt}
              onChange={(e) => updateTranslationField(activeLocaleTab, 'excerpt', e.target.value)}
              className="w-full rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/70 px-3 py-2 text-sm text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]"
            />
          </FormField>

          {previewMode ? (
            <div className="rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/60 p-5">
              {activeDraft.body.trim().length > 0 ? (
                <ArticleBody body={activeDraft.body} />
              ) : (
                <p className="text-sm text-muted">{labels.previewEmptyHint}</p>
              )}
            </div>
          ) : (
            <FormField id={`article-body-${activeLocaleTab}`} label={labels.bodyLabel}>
              <textarea
                id={`article-body-${activeLocaleTab}`}
                rows={12}
                value={activeDraft.body}
                onChange={(e) => updateTranslationField(activeLocaleTab, 'body', e.target.value)}
                required={activeLocaleTab === 'ro'}
                className="w-full rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/70 px-3 py-2 font-mono text-sm text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]"
              />
            </FormField>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FormField id={`article-seo-title-${activeLocaleTab}`} label={labels.seoTitleLabel}>
              <Input
                id={`article-seo-title-${activeLocaleTab}`}
                value={activeDraft.seoTitle}
                onChange={(e) =>
                  updateTranslationField(activeLocaleTab, 'seoTitle', e.target.value)
                }
              />
            </FormField>
            <FormField
              id={`article-seo-desc-${activeLocaleTab}`}
              label={labels.seoDescriptionLabel}
            >
              <Input
                id={`article-seo-desc-${activeLocaleTab}`}
                value={activeDraft.seoDescription}
                onChange={(e) =>
                  updateTranslationField(activeLocaleTab, 'seoDescription', e.target.value)
                }
              />
            </FormField>
          </div>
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

          {mode === 'edit' && article ? (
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
        itemLabel={article?.translation.title}
        labels={labels.confirmDelete}
        isDeleting={isDeleting}
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
