import type { ReactNode } from 'react';
import { Container } from '@/components/ui';

export default function ArticleDetailLoading(): ReactNode {
  return (
    <div className="pb-16">
      <div className="-mt-16 h-[340px] sm:h-[420px] w-full animate-pulse bg-slate-900/80" />
      <Container className="pt-10">
        <div className="mx-auto max-w-3xl space-y-4">
          <div className="h-4 w-32 animate-pulse rounded bg-white/10" />
          <div className="h-4 w-full animate-pulse rounded bg-white/8" />
          <div className="h-4 w-full animate-pulse rounded bg-white/8" />
          <div className="h-4 w-5/6 animate-pulse rounded bg-white/8" />
          <div className="mt-6 h-4 w-full animate-pulse rounded bg-white/8" />
          <div className="h-4 w-4/5 animate-pulse rounded bg-white/8" />
        </div>
      </Container>
    </div>
  );
}
