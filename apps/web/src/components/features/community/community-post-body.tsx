import type { ReactNode } from 'react';
import { splitSafeParagraphs } from '@/lib/community/format-community';
import { cn } from '@/lib/utils/cn';

export interface CommunityPostBodyProps {
  readonly body: string;
  readonly isMemorial?: boolean | undefined;
  readonly className?: string | undefined;
}

/**
 * Renders user-generated community post bodies strictly as escaped React text paragraphs.
 * Never uses `dangerouslySetInnerHTML`.
 */
export function CommunityPostBody({
  body,
  isMemorial = false,
  className,
}: Readonly<CommunityPostBodyProps>): ReactNode {
  const paragraphs = splitSafeParagraphs(body);

  return (
    <div
      className={cn(
        'space-y-4 text-base leading-relaxed',
        isMemorial ? 'text-slate-200/90' : 'text-[#E2E8F0]',
        className,
      )}
    >
      {paragraphs.map((paragraph, index) => (
        <p key={`${index}-${paragraph.slice(0, 16)}`} className="whitespace-pre-line break-words">
          {paragraph}
        </p>
      ))}
    </div>
  );
}
