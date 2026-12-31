'use client';

import {
  COMMUNITY_POST_KIND,
  COMMUNITY_POST_STATUS,
  COMMUNITY_POST_STATUSES,
  UpdateCommunityPostRequestSchema,
  type CommunityPostDetailResponse,
  type CommunityPostStatus,
} from '@borsa/shared';
import { Archive, Edit3, ExternalLink, Plus, Send, ShieldCheck, Trash2 } from 'lucide-react';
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
  type BadgeVariant,
} from '@/components/ui';
import {
  ApiProblemError,
  archiveCommunityPost,
  deleteCommunityPost,
  fetchMyCommunityPosts,
  submitCommunityPostForReview,
  updateCommunityPost,
} from '@/lib/api';
import { formatCommunityDateTime, formatPriceRon } from '@/lib/community/format-community';
import { getOwnerPostAllowedActions } from '@/lib/community/state-machine';
import type { CommunityDictionary } from '@/lib/i18n/community-dictionary';
import type { ContentLocale } from '@/lib/i18n/config';
import { cn } from '@/lib/utils/cn';

export interface MyPostsManagerLabels {
  readonly myPosts: CommunityDictionary['myPosts'];
  readonly kinds: CommunityDictionary['kinds'];
  readonly statuses: CommunityDictionary['statuses'];
  readonly composer: Pick<
    CommunityDictionary['composer'],
    'titleLabel' | 'bodyLabel' | 'locationLabel' | 'priceLabel' | 'validationSummary'
  >;
}

export interface MyPostsManagerProps {
  readonly locale: ContentLocale;
  readonly labels: MyPostsManagerLabels;
}

const STATUS_BADGE_VARIANT: Record<CommunityPostStatus, BadgeVariant> = {
  draft: 'neutral',
  pending_review: 'warn',
  published: 'open',
  rejected: 'closed',
  flagged: 'warn',
  archived: 'neutral',
};

export function MyPostsManager({ locale, labels }: Readonly<MyPostsManagerProps>): ReactNode {
  const [statusFilter, setStatusFilter] = useState<CommunityPostStatus | 'all'>('all');
  const [posts, setPosts] = useState<readonly CommunityPostDetailResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<ApiProblemError | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyPostId, setBusyPostId] = useState<number | null>(null);

  // Inline edit state for draft/rejected posts
  const [editingPostId, setEditingPostId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editBody, setEditBody] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editPriceText, setEditPriceText] = useState('');
  const [editValidationError, setEditValidationError] = useState<string | null>(null);

  const loadPosts = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await fetchMyCommunityPosts({
        page: 1,
        limit: 50,
        ...(statusFilter !== 'all' ? { status: statusFilter } : {}),
      });
      setPosts(result.items);
    } catch (err: unknown) {
      if (err instanceof ApiProblemError) {
        setError(err);
      }
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void loadPosts();
  }, [loadPosts]);

  const startEditing = (post: CommunityPostDetailResponse): void => {
    setEditingPostId(post.id);
    setEditTitle(post.title);
    setEditBody(post.body);
    setEditLocation(post.locationLabel ?? '');
    setEditPriceText(post.priceRon !== null ? String(post.priceRon) : '');
    setEditValidationError(null);
    setError(null);
    setNotice(null);
  };

  const handleSaveEdit = async (
    event: FormEvent<HTMLFormElement>,
    post: CommunityPostDetailResponse,
  ): Promise<void> => {
    event.preventDefault();
    setEditValidationError(null);
    setError(null);

    const trimmedLocation = editLocation.trim();
    const trimmedPrice = editPriceText.trim();
    const payload = {
      title: editTitle,
      body: editBody,
      locationLabel: trimmedLocation.length > 0 ? trimmedLocation : null,
      ...(post.kind === COMMUNITY_POST_KIND.SMALL_AD
        ? { priceRon: trimmedPrice.length > 0 ? Number(trimmedPrice) : null }
        : {}),
    };

    const parsed = UpdateCommunityPostRequestSchema.safeParse(payload);
    if (!parsed.success) {
      setEditValidationError(labels.composer.validationSummary);
      return;
    }

    setBusyPostId(post.id);
    try {
      const updated = await updateCommunityPost(post.id, parsed.data);
      setPosts((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      setEditingPostId(null);
      setNotice(labels.myPosts.postEditedMessage);
    } catch (err: unknown) {
      if (err instanceof ApiProblemError) {
        setError(err);
        if (err.status === 409) {
          void loadPosts();
        }
      }
    } finally {
      setBusyPostId(null);
    }
  };

  const handleSubmitForReview = async (postId: number): Promise<void> => {
    setBusyPostId(postId);
    setError(null);
    setNotice(null);
    try {
      const updated = await submitCommunityPostForReview(postId);
      setPosts((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      setNotice(labels.myPosts.statusUpdatedMessage);
    } catch (err: unknown) {
      if (err instanceof ApiProblemError) {
        setError(err);
        if (err.status === 409) {
          void loadPosts();
        }
      }
    } finally {
      setBusyPostId(null);
    }
  };

  const handleArchive = async (postId: number): Promise<void> => {
    setBusyPostId(postId);
    setError(null);
    setNotice(null);
    try {
      const updated = await archiveCommunityPost(postId);
      setPosts((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      setNotice(labels.myPosts.statusUpdatedMessage);
    } catch (err: unknown) {
      if (err instanceof ApiProblemError) {
        setError(err);
        if (err.status === 409) {
          void loadPosts();
        }
      }
    } finally {
      setBusyPostId(null);
    }
  };

  const handleDelete = async (postId: number): Promise<void> => {
    setBusyPostId(postId);
    setError(null);
    setNotice(null);
    try {
      await deleteCommunityPost(postId);
      setPosts((prev) => prev.filter((item) => item.id !== postId));
      setNotice(labels.myPosts.postDeletedMessage);
    } catch (err: unknown) {
      if (err instanceof ApiProblemError) {
        setError(err);
      }
    } finally {
      setBusyPostId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setStatusFilter('all');
            }}
            className={cn(
              'rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
              statusFilter === 'all'
                ? 'border-sky-400/50 bg-sky-400/15 text-primary'
                : 'border-white/12 bg-slate-900/50 text-secondary hover:text-primary',
            )}
          >
            {labels.myPosts.filterAllStatuses}
          </button>
          {COMMUNITY_POST_STATUSES.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => {
                setStatusFilter(status);
              }}
              className={cn(
                'rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                statusFilter === status
                  ? 'border-sky-400/50 bg-sky-400/15 text-primary'
                  : 'border-white/12 bg-slate-900/50 text-secondary hover:text-primary',
              )}
            >
              {labels.statuses[status]}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/${locale}/account`} className={buttonClassName('outline', 'sm')}>
            {labels.myPosts.backToAccountCta}
          </Link>
          <Link href={`/${locale}/comunitate/nou`} className={buttonClassName('primary', 'sm')}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            {labels.myPosts.newPostCta}
          </Link>
        </div>
      </div>

      {error ? (
        <ProblemBanner
          error={error}
          requestIdLabel="Request ID"
          rateLimitPrefix="Retry in"
          rateLimitSecondsSuffix="s"
        />
      ) : null}
      {notice ? <StatusBanner variant="success" message={notice} /> : null}

      {isLoading ? (
        <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/80 p-8 text-center text-sm text-secondary">
          {labels.myPosts.loadingLabel}
        </div>
      ) : posts.length === 0 ? (
        <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/80 p-8 text-center">
          <h2 className="font-display text-lg font-semibold text-primary">
            {labels.myPosts.emptyTitle}
          </h2>
          <p className="mt-2 text-sm text-secondary">{labels.myPosts.emptyDescription}</p>
          <div className="mt-5">
            <Link href={`/${locale}/comunitate/nou`} className={buttonClassName('primary', 'md')}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              {labels.myPosts.newPostCta}
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => {
            const actions = getOwnerPostAllowedActions(post.status);
            const isBusy = busyPostId === post.id;
            const isEditing = editingPostId === post.id;
            const isMemorial = post.kind === COMMUNITY_POST_KIND.MEMORIAL;

            return (
              <article
                key={post.id}
                className={cn(
                  'rounded-2xl border p-5 backdrop-blur-xl',
                  isMemorial
                    ? 'border-white/10 bg-[var(--memorial-surface)]/95'
                    : 'border-[var(--glass-border)] bg-[var(--bg-surface)]/85',
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={STATUS_BADGE_VARIANT[post.status]}>
                        {labels.statuses[post.status]}
                      </Badge>
                      <span className="text-xs font-medium text-muted">
                        {labels.kinds[post.kind]}
                      </span>
                      {post.priceRon !== null ? (
                        <span className="tabular-nums text-xs font-semibold text-primary">
                          {formatPriceRon(post.priceRon, locale)}
                        </span>
                      ) : null}
                    </div>
                    <h2 className="font-display text-lg font-semibold text-primary">
                      {post.title}
                    </h2>
                  </div>

                  <div className="text-right text-xs text-muted tabular-nums">
                    <div>
                      {labels.myPosts.createdAtLabel}:{' '}
                      {formatCommunityDateTime(post.createdAt, locale)}
                    </div>
                    {post.submittedAt ? (
                      <div>
                        {labels.myPosts.submittedAtLabel}:{' '}
                        {formatCommunityDateTime(post.submittedAt, locale)}
                      </div>
                    ) : null}
                    {post.publishedAt ? (
                      <div>
                        {labels.myPosts.publishedAtLabel}:{' '}
                        {formatCommunityDateTime(post.publishedAt, locale)}
                      </div>
                    ) : null}
                  </div>
                </div>

                {post.status === COMMUNITY_POST_STATUS.REJECTED ? (
                  <p className="mt-3 rounded-xl border border-red-400/25 bg-red-500/10 px-3 py-2 text-xs text-red-200">
                    {labels.myPosts.rejectedHint}
                  </p>
                ) : null}
                {post.status === COMMUNITY_POST_STATUS.PENDING_REVIEW ? (
                  <p className="mt-3 rounded-xl border border-amber-400/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                    {labels.myPosts.pendingHint}
                  </p>
                ) : null}
                {post.status === COMMUNITY_POST_STATUS.FLAGGED ? (
                  <p className="mt-3 rounded-xl border border-amber-400/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                    {labels.myPosts.flaggedHint}
                  </p>
                ) : null}

                {isEditing ? (
                  <form
                    onSubmit={(event) => void handleSaveEdit(event, post)}
                    className="mt-4 space-y-4 border-t border-white/10 pt-4"
                  >
                    {editValidationError ? (
                      <StatusBanner variant="error" message={editValidationError} />
                    ) : null}
                    <FormField
                      label={labels.composer.titleLabel}
                      id={`edit-title-${post.id}`}
                      required
                    >
                      <Input
                        id={`edit-title-${post.id}`}
                        value={editTitle}
                        onChange={(event) => {
                          setEditTitle(event.target.value);
                        }}
                        maxLength={200}
                      />
                    </FormField>
                    <FormField
                      label={labels.composer.bodyLabel}
                      id={`edit-body-${post.id}`}
                      required
                    >
                      <textarea
                        id={`edit-body-${post.id}`}
                        rows={4}
                        maxLength={5000}
                        value={editBody}
                        onChange={(event) => {
                          setEditBody(event.target.value);
                        }}
                        className="w-full rounded-xl border border-white/15 bg-slate-950/75 px-3.5 py-2.5 text-sm text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]"
                      />
                    </FormField>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <FormField
                        label={labels.composer.locationLabel}
                        id={`edit-location-${post.id}`}
                      >
                        <Input
                          id={`edit-location-${post.id}`}
                          value={editLocation}
                          onChange={(event) => {
                            setEditLocation(event.target.value);
                          }}
                          maxLength={160}
                        />
                      </FormField>
                      {post.kind === COMMUNITY_POST_KIND.SMALL_AD ? (
                        <FormField label={labels.composer.priceLabel} id={`edit-price-${post.id}`}>
                          <Input
                            id={`edit-price-${post.id}`}
                            type="number"
                            min={0}
                            value={editPriceText}
                            onChange={(event) => {
                              setEditPriceText(event.target.value);
                            }}
                            className="tabular-nums"
                          />
                        </FormField>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap justify-end gap-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setEditingPostId(null);
                        }}
                      >
                        {labels.myPosts.cancelEditButton}
                      </Button>
                      <Button type="submit" variant="primary" size="sm" disabled={isBusy}>
                        {isBusy ? labels.myPosts.actionInProgress : labels.myPosts.saveEditButton}
                      </Button>
                    </div>
                  </form>
                ) : (
                  <>
                    <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-secondary">
                      {post.body}
                    </p>

                    {post.memorialConsent ? (
                      <div className="mt-3 inline-flex items-center gap-1.5 text-xs text-slate-300">
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        {labels.myPosts.memorialConsentRecorded}
                      </div>
                    ) : null}

                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
                      {actions.isPubliclyVisible ? (
                        <Link
                          href={`/${locale}/comunitate/${post.id}`}
                          className={buttonClassName('glass', 'sm')}
                        >
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          {labels.myPosts.viewPublicLink}
                        </Link>
                      ) : null}

                      {actions.canEdit ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => {
                            startEditing(post);
                          }}
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          {labels.myPosts.editButton}
                        </Button>
                      ) : null}

                      {actions.canSubmit ? (
                        <Button
                          type="button"
                          variant="primary"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => {
                            void handleSubmitForReview(post.id);
                          }}
                        >
                          <Send className="h-3.5 w-3.5" aria-hidden="true" />
                          {labels.myPosts.submitForReviewButton}
                        </Button>
                      ) : null}

                      {actions.canArchive ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => {
                            void handleArchive(post.id);
                          }}
                        >
                          <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                          {labels.myPosts.archiveButton}
                        </Button>
                      ) : null}

                      {actions.canDelete ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => {
                            void handleDelete(post.id);
                          }}
                          className="text-red-300 hover:bg-red-500/15 hover:text-red-200"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          {labels.myPosts.deleteButton}
                        </Button>
                      ) : null}
                    </div>
                  </>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
