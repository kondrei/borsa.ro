import type { ReactNode } from 'react';
import { Container } from '@/components/ui';

export default function CategoryLoading(): ReactNode {
  return (
    <div className="pb-16">
      <div className="-mt-16 h-[340px] sm:h-[400px] w-full animate-pulse bg-slate-900/80" />
      <Container className="pt-8">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="aspect-[16/10] w-full animate-pulse rounded-2xl border border-white/10 bg-[var(--bg-surface)]"
            />
          ))}
        </div>
      </Container>
    </div>
  );
}
