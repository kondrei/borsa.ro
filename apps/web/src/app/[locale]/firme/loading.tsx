import type { ReactNode } from 'react';
import { Container } from '@/components/ui';

export default function DirectoryLoading(): ReactNode {
  return (
    <div className="pb-16">
      <div className="h-[320px] sm:h-[380px] -mt-16 animate-pulse bg-[var(--bg-surface)]" />
      <Container className="mt-8 space-y-6">
        <div className="h-28 animate-pulse rounded-2xl border border-white/10 bg-[var(--bg-surface)]" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
            <div className="h-64 animate-pulse rounded-2xl border border-white/10 bg-[var(--bg-surface)]" />
            <div className="h-64 animate-pulse rounded-2xl border border-white/10 bg-[var(--bg-surface)]" />
            <div className="h-64 animate-pulse rounded-2xl border border-white/10 bg-[var(--bg-surface)]" />
            <div className="h-64 animate-pulse rounded-2xl border border-white/10 bg-[var(--bg-surface)]" />
          </div>
          <div className="hidden lg:block lg:col-span-5">
            <div className="h-[480px] animate-pulse rounded-2xl border border-white/10 bg-[var(--bg-surface)]" />
          </div>
        </div>
      </Container>
    </div>
  );
}
