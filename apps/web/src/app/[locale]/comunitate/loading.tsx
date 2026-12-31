import type { ReactNode } from 'react';
import { Container } from '@/components/ui';

export default function CommunityBoardLoading(): ReactNode {
  return (
    <div className="pb-20">
      <div className="-mt-16 h-[340px] animate-pulse bg-slate-900/80" />
      <Container className="mt-10">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <div
              key={index}
              className="h-56 animate-pulse rounded-2xl border border-white/10 bg-[var(--bg-surface)]/70 p-5"
            />
          ))}
        </div>
      </Container>
    </div>
  );
}
