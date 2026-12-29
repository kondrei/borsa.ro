import type { ReactNode } from 'react';
import { serializeJsonLd } from '@/lib/seo';

export interface JsonLdScriptProps {
  data: Record<string, unknown>;
}

/**
 * Vetted JSON-LD script renderer.
 * Uses `serializeJsonLd` which escapes `<`, U+2028, and U+2029 so script breakout is impossible.
 */
export function JsonLdScript({ data }: Readonly<JsonLdScriptProps>): ReactNode {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
