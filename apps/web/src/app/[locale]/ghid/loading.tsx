import type { ReactNode } from 'react';
import { Container, GlassPanel } from '@/components/ui';

export default function GuidesLoading(): ReactNode {
  return (
    <div className="pb-16">
      <div className="-mt-16 h-[340px] sm:h-[400px] w-full animate-pulse bg-slate-900/80" />
      <Container className="space-y-6 pt-8">
        <GlassPanel padding="md" className="h-24 animate-pulse">
          <div className="h-4 w-32 rounded bg-white/10" />
          <div className="mt-3 flex gap-2">
            <div className="h-7 w-24 rounded-full bg-white/8" />
            <div className="h-7 w-24 rounded-full bg-white/8" />
            <div className="h-7 w-24 rounded-full bg-white/8" />
          </div>
        </GlassPanel>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          {[0, 1, 2, 3, 4, 5].map((item) => (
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
