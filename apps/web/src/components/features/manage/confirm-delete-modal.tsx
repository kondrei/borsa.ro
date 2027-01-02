'use client';

import { AlertTriangle } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { Button } from '@/components/ui';
import type { ManageConfirmDeleteLabels } from '@/lib/i18n';

export interface ConfirmDeleteModalProps {
  readonly open: boolean;
  readonly itemLabel?: string | undefined;
  readonly labels: ManageConfirmDeleteLabels;
  readonly isDeleting: boolean;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
}

export function ConfirmDeleteModal({
  open,
  itemLabel,
  labels,
  isDeleting,
  onCancel,
  onConfirm,
}: Readonly<ConfirmDeleteModalProps>): ReactNode {
  useEffect(() => {
    if (!open) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && !isDeleting) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isDeleting, onCancel, open]);

  if (!open) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-delete-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)] p-6 shadow-2xl shadow-black/60 space-y-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-500/15 text-[var(--status-closed)]">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h2
              id="confirm-delete-modal-title"
              className="font-display text-lg font-semibold text-primary"
            >
              {labels.title}
            </h2>
            {itemLabel ? (
              <p className="text-sm font-medium text-[var(--accent-alpine)]">{itemLabel}</p>
            ) : null}
            <p className="text-sm text-secondary">{labels.description}</p>
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-2.5 pt-2">
          <Button type="button" variant="outline" disabled={isDeleting} onClick={onCancel}>
            {labels.cancelCta}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="border-red-500/40 text-red-300 hover:bg-red-500/15"
            disabled={isDeleting}
            onClick={onConfirm}
          >
            {isDeleting ? labels.deletingCta : labels.confirmCta}
          </Button>
        </div>
      </div>
    </div>
  );
}
