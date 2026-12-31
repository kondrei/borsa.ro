import type { ReactNode } from 'react';
import { Container } from '@/components/ui';

export default function CommunityPostDetailLoading(): ReactNode {
  return (
    <div className="pb-20 pt-10">
      <Container className="max-w-3xl">
        <div className="h-96 animate-pulse rounded-2xl border border-white/10 bg-[var(--bg-surface)]/80 p-8" />
      </Container>
    </div>
  );
}
