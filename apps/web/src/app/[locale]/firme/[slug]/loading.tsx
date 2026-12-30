import type { ReactNode } from 'react';
import { Container } from '@/components/ui';

export default function BusinessDetailLoading(): ReactNode {
  return (
    <div className="pb-16">
      <div className="h-[320px] sm:h-[380px] -mt-16 animate-pulse bg-[var(--bg-surface)]" />
      <Container className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="h-56 animate-pulse rounded-2xl border border-white/10 bg-[var(--bg-surface)]" />
          <div className="h-72 animate-pulse rounded-2xl border border-white/10 bg-[var(--bg-surface)]" />
        </div>
        <div className="space-y-6 lg:col-span-5">
          <div className="h-80 animate-pulse rounded-2xl border border-white/10 bg-[var(--bg-surface)]" />
          <div className="h-44 animate-pulse rounded-2xl border border-white/10 bg-[var(--bg-surface)]" />
        </div>
      </Container>
    </div>
  );
}
