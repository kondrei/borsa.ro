'use client';

import {
  CreateCategoryRequestSchema,
  CreateTagRequestSchema,
  UpdateCategoryRequestSchema,
  UpdateTagRequestSchema,
  type CategoryResponse,
  type ContentLocale,
  type TagResponse,
} from '@borsa/shared';
import { ArrowLeft, Pencil, Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Button, FormField, Input, ProblemBanner, StatusBanner } from '@/components/ui';
import {
  ApiProblemError,
  createManageCategory,
  createManageTag,
  deleteManageCategory,
  deleteManageTag,
  listManageCategories,
  listManageTags,
  updateManageCategory,
  updateManageTag,
} from '@/lib/api';
import type { ManageTaxonomiesLabels } from '@/lib/i18n';
import { slugifyText } from '@/lib/manage/datetime';
import { cn } from '@/lib/utils/cn';
import {
  normalizeUnknownError,
  problemToFieldErrors,
  zodIssuesToFieldErrors,
  type FieldErrorMap,
} from '../auth/form-errors';
import { ConfirmDeleteModal } from './confirm-delete-modal';

export interface ManageTaxonomiesPanelProps {
  readonly locale: ContentLocale;
  readonly labels: ManageTaxonomiesLabels;
}

export function ManageTaxonomiesPanel({
  locale,
  labels,
}: Readonly<ManageTaxonomiesPanelProps>): ReactNode {
  const [activeTab, setActiveTab] = useState<'categories' | 'tags'>('categories');
  const [categories, setCategories] = useState<readonly CategoryResponse[]>([]);
  const [tags, setTags] = useState<readonly TagResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<ApiProblemError | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrorMap>({});

  // Category form state
  const [editingCategoryId, setEditingCategoryId] = useState<number | null>(null);
  const [catSlug, setCatSlug] = useState('');
  const [catNameRo, setCatNameRo] = useState('');
  const [catNameEn, setCatNameEn] = useState('');
  const [catNameIt, setCatNameIt] = useState('');
  const [catDescRo, setCatDescRo] = useState('');
  const [catSortOrder, setCatSortOrder] = useState('0');
  const [isSavingCategory, setIsSavingCategory] = useState(false);

  // Tag form state
  const [editingTagId, setEditingTagId] = useState<number | null>(null);
  const [tagSlug, setTagSlug] = useState('');
  const [tagName, setTagName] = useState('');
  const [isSavingTag, setIsSavingTag] = useState(false);

  // Delete modal
  const [deleteCategoryTarget, setDeleteCategoryTarget] = useState<CategoryResponse | null>(null);
  const [deleteTagTarget, setDeleteTagTarget] = useState<TagResponse | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadData = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    setError(null);
    try {
      const [catRes, tagRes] = await Promise.all([listManageCategories(), listManageTags()]);
      setCategories(catRes.items);
      setTags(tagRes.items);
    } catch (err: unknown) {
      setError(normalizeUnknownError(err, labels.genericError));
    } finally {
      setIsLoading(false);
    }
  }, [labels.genericError]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const resetCategoryForm = (): void => {
    setEditingCategoryId(null);
    setCatSlug('');
    setCatNameRo('');
    setCatNameEn('');
    setCatNameIt('');
    setCatDescRo('');
    setCatSortOrder('0');
    setFieldErrors({});
  };

  const resetTagForm = (): void => {
    setEditingTagId(null);
    setTagSlug('');
    setTagName('');
    setFieldErrors({});
  };

  const handleCategorySubmit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    setFieldErrors({});
    setError(null);
    setNotice(null);

    const payload = {
      slug: catSlug.trim(),
      nameRo: catNameRo.trim(),
      nameEn: catNameEn.trim() || null,
      nameIt: catNameIt.trim() || null,
      descriptionRo: catDescRo.trim() || null,
      sortOrder: Number.parseInt(catSortOrder, 10) || 0,
    };

    if (editingCategoryId === null) {
      const parsed = CreateCategoryRequestSchema.safeParse(payload);
      if (!parsed.success) {
        setFieldErrors(zodIssuesToFieldErrors(parsed.error.issues));
        return;
      }
      setIsSavingCategory(true);
      try {
        await createManageCategory(parsed.data);
        resetCategoryForm();
        setNotice(labels.savedNotice);
        await loadData();
      } catch (err: unknown) {
        const problem = normalizeUnknownError(err, labels.genericError);
        setError(problem);
        setFieldErrors(problemToFieldErrors(problem));
      } finally {
        setIsSavingCategory(false);
      }
      return;
    }

    const parsed = UpdateCategoryRequestSchema.safeParse(payload);
    if (!parsed.success) {
      setFieldErrors(zodIssuesToFieldErrors(parsed.error.issues));
      return;
    }
    setIsSavingCategory(true);
    try {
      await updateManageCategory(editingCategoryId, parsed.data);
      resetCategoryForm();
      setNotice(labels.savedNotice);
      await loadData();
    } catch (err: unknown) {
      const problem = normalizeUnknownError(err, labels.genericError);
      setError(problem);
      setFieldErrors(problemToFieldErrors(problem));
    } finally {
      setIsSavingCategory(false);
    }
  };

  const handleTagSubmit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    setFieldErrors({});
    setError(null);
    setNotice(null);

    const payload = {
      slug: tagSlug.trim(),
      name: tagName.trim(),
    };

    if (editingTagId === null) {
      const parsed = CreateTagRequestSchema.safeParse(payload);
      if (!parsed.success) {
        setFieldErrors(zodIssuesToFieldErrors(parsed.error.issues));
        return;
      }
      setIsSavingTag(true);
      try {
        await createManageTag(parsed.data);
        resetTagForm();
        setNotice(labels.savedNotice);
        await loadData();
      } catch (err: unknown) {
        const problem = normalizeUnknownError(err, labels.genericError);
        setError(problem);
        setFieldErrors(problemToFieldErrors(problem));
      } finally {
        setIsSavingTag(false);
      }
      return;
    }

    const parsed = UpdateTagRequestSchema.safeParse(payload);
    if (!parsed.success) {
      setFieldErrors(zodIssuesToFieldErrors(parsed.error.issues));
      return;
    }
    setIsSavingTag(true);
    try {
      await updateManageTag(editingTagId, parsed.data);
      resetTagForm();
      setNotice(labels.savedNotice);
      await loadData();
    } catch (err: unknown) {
      const problem = normalizeUnknownError(err, labels.genericError);
      setError(problem);
      setFieldErrors(problemToFieldErrors(problem));
    } finally {
      setIsSavingTag(false);
    }
  };

  const handleConfirmDeleteCategory = async (): Promise<void> => {
    if (!deleteCategoryTarget) {
      return;
    }
    setIsDeleting(true);
    setError(null);
    setNotice(null);
    try {
      await deleteManageCategory(deleteCategoryTarget.id);
      if (editingCategoryId === deleteCategoryTarget.id) {
        resetCategoryForm();
      }
      setDeleteCategoryTarget(null);
      setNotice(labels.deletedNotice);
      await loadData();
    } catch (err: unknown) {
      setError(normalizeUnknownError(err, labels.genericError));
      setDeleteCategoryTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleConfirmDeleteTag = async (): Promise<void> => {
    if (!deleteTagTarget) {
      return;
    }
    setIsDeleting(true);
    setError(null);
    setNotice(null);
    try {
      await deleteManageTag(deleteTagTarget.id);
      if (editingTagId === deleteTagTarget.id) {
        resetTagForm();
      }
      setDeleteTagTarget(null);
      setNotice(labels.deletedNotice);
      await loadData();
    } catch (err: unknown) {
      setError(normalizeUnknownError(err, labels.genericError));
      setDeleteTagTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 p-5 shadow-2xl shadow-black/40 backdrop-blur-xl space-y-4">
        <div className="space-y-1">
          <Link
            href={`/${locale}/dashboard/manage/articles`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{labels.backToArticlesCta}</span>
          </Link>
          <h1 className="font-display text-2xl font-bold text-primary">{labels.title}</h1>
          <p className="text-sm text-secondary">{labels.subtitle}</p>
        </div>

        <div className="flex gap-2" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'categories'}
            onClick={() => setActiveTab('categories')}
            className={cn(
              'rounded-xl px-4 py-2 text-xs font-semibold transition-colors',
              activeTab === 'categories'
                ? 'bg-[var(--accent-alpine)] text-[var(--bg-canvas)]'
                : 'border border-[var(--glass-border)] text-secondary hover:text-primary',
            )}
          >
            {labels.categoriesTab} ({categories.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'tags'}
            onClick={() => setActiveTab('tags')}
            className={cn(
              'rounded-xl px-4 py-2 text-xs font-semibold transition-colors',
              activeTab === 'tags'
                ? 'bg-[var(--accent-alpine)] text-[var(--bg-canvas)]'
                : 'border border-[var(--glass-border)] text-secondary hover:text-primary',
            )}
          >
            {labels.tagsTab} ({tags.length})
          </button>
        </div>

        {error ? <ProblemBanner error={error} requestIdLabel={labels.requestIdLabel} /> : null}
        {notice ? <StatusBanner variant="success" message={notice} /> : null}
      </div>

      {activeTab === 'categories' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
          <form
            onSubmit={(e) => void handleCategorySubmit(e)}
            className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 p-5 backdrop-blur-xl space-y-4 h-fit"
          >
            <h2 className="font-display text-base font-semibold text-primary">
              {editingCategoryId === null ? labels.createCategoryTitle : labels.editCategoryTitle}
            </h2>
            <FormField id="cat-name-ro" label={labels.nameRoLabel} error={fieldErrors['nameRo']}>
              <Input
                id="cat-name-ro"
                value={catNameRo}
                onChange={(e) => {
                  setCatNameRo(e.target.value);
                  if (editingCategoryId === null) {
                    setCatSlug(slugifyText(e.target.value));
                  }
                }}
                required
              />
            </FormField>
            <FormField id="cat-slug" label={labels.slugLabel} error={fieldErrors['slug']}>
              <Input
                id="cat-slug"
                value={catSlug}
                onChange={(e) => setCatSlug(e.target.value)}
                required
              />
            </FormField>
            <FormField id="cat-name-en" label={labels.nameEnLabel}>
              <Input
                id="cat-name-en"
                value={catNameEn}
                onChange={(e) => setCatNameEn(e.target.value)}
              />
            </FormField>
            <FormField id="cat-name-it" label={labels.nameItLabel}>
              <Input
                id="cat-name-it"
                value={catNameIt}
                onChange={(e) => setCatNameIt(e.target.value)}
              />
            </FormField>
            <FormField id="cat-desc-ro" label={labels.descriptionRoLabel}>
              <textarea
                id="cat-desc-ro"
                rows={2}
                value={catDescRo}
                onChange={(e) => setCatDescRo(e.target.value)}
                className="w-full rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/70 px-3 py-2 text-sm text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]"
              />
            </FormField>
            <FormField id="cat-sort-order" label={labels.sortOrderLabel}>
              <Input
                id="cat-sort-order"
                type="number"
                min={0}
                value={catSortOrder}
                onChange={(e) => setCatSortOrder(e.target.value)}
                className="tabular-nums"
              />
            </FormField>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" variant="primary" size="sm" disabled={isSavingCategory}>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{editingCategoryId === null ? labels.createCta : labels.saveCta}</span>
              </Button>
              {editingCategoryId !== null ? (
                <Button type="button" variant="outline" size="sm" onClick={resetCategoryForm}>
                  {labels.cancelEditCta}
                </Button>
              ) : null}
            </div>
          </form>

          <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 shadow-2xl shadow-black/40 backdrop-blur-xl overflow-hidden">
            {isLoading ? (
              <p className="p-6 text-sm text-secondary">{labels.loading}</p>
            ) : categories.length === 0 ? (
              <p className="p-6 text-sm text-secondary">{labels.emptyCategories}</p>
            ) : (
              <div className="divide-y divide-white/10">
                {categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-[var(--bg-surface-hover)]"
                  >
                    <div>
                      <p className="font-semibold text-primary">{cat.nameRo}</p>
                      <p className="text-xs text-muted tabular-nums">
                        #{cat.id} · /{cat.slug} · sort {cat.sortOrder}
                        {cat.nameEn ? ` · EN: ${cat.nameEn}` : ''}
                        {cat.nameIt ? ` · IT: ${cat.nameIt}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditingCategoryId(cat.id);
                          setCatSlug(cat.slug);
                          setCatNameRo(cat.nameRo);
                          setCatNameEn(cat.nameEn ?? '');
                          setCatNameIt(cat.nameIt ?? '');
                          setCatDescRo(cat.descriptionRo ?? '');
                          setCatSortOrder(String(cat.sortOrder));
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{labels.editCta}</span>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        className="border-red-500/40 text-red-300 hover:bg-red-500/15"
                        size="sm"
                        onClick={() => setDeleteCategoryTarget(cat)}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
          <form
            onSubmit={(e) => void handleTagSubmit(e)}
            className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 p-5 backdrop-blur-xl space-y-4 h-fit"
          >
            <h2 className="font-display text-base font-semibold text-primary">
              {editingTagId === null ? labels.createTagTitle : labels.editTagTitle}
            </h2>
            <FormField id="tag-name" label={labels.tagNameLabel} error={fieldErrors['name']}>
              <Input
                id="tag-name"
                value={tagName}
                onChange={(e) => {
                  setTagName(e.target.value);
                  if (editingTagId === null) {
                    setTagSlug(slugifyText(e.target.value));
                  }
                }}
                required
              />
            </FormField>
            <FormField id="tag-slug" label={labels.slugLabel} error={fieldErrors['slug']}>
              <Input
                id="tag-slug"
                value={tagSlug}
                onChange={(e) => setTagSlug(e.target.value)}
                required
              />
            </FormField>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" variant="primary" size="sm" disabled={isSavingTag}>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{editingTagId === null ? labels.createCta : labels.saveCta}</span>
              </Button>
              {editingTagId !== null ? (
                <Button type="button" variant="outline" size="sm" onClick={resetTagForm}>
                  {labels.cancelEditCta}
                </Button>
              ) : null}
            </div>
          </form>

          <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 shadow-2xl shadow-black/40 backdrop-blur-xl overflow-hidden">
            {isLoading ? (
              <p className="p-6 text-sm text-secondary">{labels.loading}</p>
            ) : tags.length === 0 ? (
              <p className="p-6 text-sm text-secondary">{labels.emptyTags}</p>
            ) : (
              <div className="divide-y divide-white/10">
                {tags.map((tag) => (
                  <div
                    key={tag.id}
                    className="flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-[var(--bg-surface-hover)]"
                  >
                    <div>
                      <p className="font-semibold text-primary">#{tag.name}</p>
                      <p className="text-xs text-muted tabular-nums">
                        #{tag.id} · /{tag.slug}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditingTagId(tag.id);
                          setTagSlug(tag.slug);
                          setTagName(tag.name);
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{labels.editCta}</span>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        className="border-red-500/40 text-red-300 hover:bg-red-500/15"
                        size="sm"
                        onClick={() => setDeleteTagTarget(tag)}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmDeleteModal
        open={deleteCategoryTarget !== null}
        itemLabel={deleteCategoryTarget?.nameRo}
        labels={labels.confirmDeleteCategory}
        isDeleting={isDeleting}
        onCancel={() => setDeleteCategoryTarget(null)}
        onConfirm={() => void handleConfirmDeleteCategory()}
      />

      <ConfirmDeleteModal
        open={deleteTagTarget !== null}
        itemLabel={deleteTagTarget?.name}
        labels={labels.confirmDeleteTag}
        isDeleting={isDeleting}
        onCancel={() => setDeleteTagTarget(null)}
        onConfirm={() => void handleConfirmDeleteTag()}
      />
    </div>
  );
}
