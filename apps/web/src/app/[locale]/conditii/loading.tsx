import type { ReactNode } from 'react';
import { Container, GlassPanel } from '@/components/ui';

export default function ConditionsLoading(): ReactNode {
  return (
    <div className="pb-16">
      <div className="-mt-16 h-[340px] sm:h-[400px] w-full animate-pulse bg-slate-900/80" />
      <Container className="pt-8">
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((item) => (
            <GlassPanel key={item} padding="lg" className="h-64 animate-pulse">
              <div className="h-5 w-40 rounded-lg bg-white/10" />
              <div className="mt-4 h-4 w-full rounded bg-white/8" />
              <div className="mt-2 h-4 w-3/4 rounded bg-white/8" />
              <div className="mt-6 grid grid-cols-2 gap-3">
                <div className="h-12 rounded-xl bg-white/6" />
                <div className="h-12 rounded-xl bg-white/6" />
              </div>
            </GlassPanel>
          ))}
        </div>
      </Container>
    </div>
  );
}
