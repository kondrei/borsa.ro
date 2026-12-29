import type { ReactNode } from 'react';

export interface ArticleBodyProps {
  body: string;
}

const SAFE_URL_PROTOCOLS = new Set(['http:', 'https:']);

function sanitizeHref(rawHref: string): string | null {
  const trimmed = rawHref.trim();
  if (trimmed.startsWith('/')) {
    return trimmed.startsWith('//') ? null : trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    return SAFE_URL_PROTOCOLS.has(parsed.protocol) ? parsed.toString() : null;
  } catch {
    return null;
  }
}

const INLINE_TOKEN_REGEX = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let tokenIndex = 0;

  for (const match of text.matchAll(INLINE_TOKEN_REGEX)) {
    const matchText = match[0];
    const index = match.index ?? 0;

    if (index > lastIndex) {
      nodes.push(text.slice(lastIndex, index));
    }

    const tokenKey = `${keyPrefix}-${tokenIndex}`;
    tokenIndex += 1;

    if (matchText.startsWith('**') && matchText.endsWith('**')) {
      nodes.push(
        <strong key={tokenKey} className="font-semibold text-primary">
          {matchText.slice(2, -2)}
        </strong>,
      );
    } else if (matchText.startsWith('*') && matchText.endsWith('*')) {
      nodes.push(
        <em key={tokenKey} className="italic text-[#E2E8F0]">
          {matchText.slice(1, -1)}
        </em>,
      );
    } else if (matchText.startsWith('`') && matchText.endsWith('`')) {
      nodes.push(
        <code
          key={tokenKey}
          className="rounded-md border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[0.9em] text-sky-300"
        >
          {matchText.slice(1, -1)}
        </code>,
      );
    } else if (matchText.startsWith('[')) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(matchText);
      const label = linkMatch?.[1];
      const rawUrl = linkMatch?.[2];
      const safeUrl = rawUrl ? sanitizeHref(rawUrl) : null;
      if (label && safeUrl) {
        const isExternal = safeUrl.startsWith('http://') || safeUrl.startsWith('https://');
        nodes.push(
          <a
            key={tokenKey}
            href={safeUrl}
            target={isExternal ? '_blank' : undefined}
            rel={isExternal ? 'noopener noreferrer' : undefined}
            className="font-medium text-[var(--accent-alpine)] underline decoration-sky-400/40 underline-offset-4 transition-colors hover:text-sky-300"
          >
            {label}
          </a>,
        );
      } else {
        nodes.push(matchText);
      }
    } else {
      nodes.push(matchText);
    }

    lastIndex = index + matchText.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

type BlockNode =
  | { kind: 'heading'; level: 2 | 3 | 4; text: string }
  | { kind: 'paragraph'; text: string }
  | { kind: 'blockquote'; text: string }
  | { kind: 'ul'; items: string[] }
  | { kind: 'ol'; items: string[] }
  | { kind: 'hr' };

function parseMarkdownBlocks(rawBody: string): BlockNode[] {
  const lines = rawBody.replaceAll('\r\n', '\n').split('\n');
  const blocks: BlockNode[] = [];
  let index = 0;

  while (index < lines.length) {
    const currentLine = lines[index] ?? '';
    const trimmed = currentLine.trim();

    if (trimmed.length === 0) {
      index += 1;
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push({ kind: 'hr' });
      index += 1;
      continue;
    }

    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      const hashes = headingMatch[1]?.length ?? 2;
      const text = headingMatch[2]?.trim() ?? '';
      const level: 2 | 3 | 4 = hashes <= 2 ? 2 : hashes === 3 ? 3 : 4;
      blocks.push({ kind: 'heading', level, text });
      index += 1;
      continue;
    }

    if (trimmed.startsWith('> ')) {
      const quoteLines: string[] = [];
      while (index < lines.length) {
        const candidate = (lines[index] ?? '').trim();
        if (!candidate.startsWith('> ')) {
          break;
        }
        quoteLines.push(candidate.slice(2).trim());
        index += 1;
      }
      blocks.push({ kind: 'blockquote', text: quoteLines.join(' ') });
      continue;
    }

    if (/^[-*+]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (index < lines.length) {
        const candidate = (lines[index] ?? '').trim();
        const itemMatch = /^[-*+]\s+(.+)$/.exec(candidate);
        if (!itemMatch || !itemMatch[1]) {
          break;
        }
        items.push(itemMatch[1].trim());
        index += 1;
      }
      blocks.push({ kind: 'ul', items });
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (index < lines.length) {
        const candidate = (lines[index] ?? '').trim();
        const itemMatch = /^\d+\.\s+(.+)$/.exec(candidate);
        if (!itemMatch || !itemMatch[1]) {
          break;
        }
        items.push(itemMatch[1].trim());
        index += 1;
      }
      blocks.push({ kind: 'ol', items });
      continue;
    }

    const paragraphLines: string[] = [];
    while (index < lines.length) {
      const candidate = (lines[index] ?? '').trim();
      if (
        candidate.length === 0 ||
        /^(#{1,4})\s+/.test(candidate) ||
        candidate.startsWith('> ') ||
        /^[-*+]\s+/.test(candidate) ||
        /^\d+\.\s+/.test(candidate) ||
        /^(-{3,}|\*{3,}|_{3,})$/.test(candidate)
      ) {
        break;
      }
      paragraphLines.push(candidate);
      index += 1;
    }
    blocks.push({ kind: 'paragraph', text: paragraphLines.join(' ') });
  }

  return blocks;
}

export function estimateReadingTimeMinutes(body: string): number {
  const words = body
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 0).length;
  return Math.max(1, Math.ceil(words / 200));
}

export function ArticleBody({ body }: Readonly<ArticleBodyProps>): ReactNode {
  const blocks = parseMarkdownBlocks(body);

  return (
    <div className="max-w-3xl space-y-5 text-base sm:text-[1.0625rem] leading-relaxed text-[#E2E8F0]">
      {blocks.map((block, idx) => {
        const blockKey = `block-${idx}`;

        if (block.kind === 'hr') {
          return <hr key={blockKey} className="my-8 border-white/10" />;
        }

        if (block.kind === 'heading') {
          if (block.level === 2) {
            return (
              <h2
                key={blockKey}
                className="pt-4 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-50"
              >
                {renderInline(block.text, blockKey)}
              </h2>
            );
          }
          if (block.level === 3) {
            return (
              <h3
                key={blockKey}
                className="pt-3 font-display text-xl sm:text-2xl font-semibold tracking-tight text-slate-50"
              >
                {renderInline(block.text, blockKey)}
              </h3>
            );
          }
          return (
            <h4
              key={blockKey}
              className="pt-2 font-display text-lg font-semibold tracking-tight text-slate-100"
            >
              {renderInline(block.text, blockKey)}
            </h4>
          );
        }

        if (block.kind === 'blockquote') {
          return (
            <blockquote
              key={blockKey}
              className="rounded-r-xl border-l-2 border-[var(--accent-alpine)] bg-white/[0.03] px-5 py-3.5 text-slate-200 italic"
            >
              {renderInline(block.text, blockKey)}
            </blockquote>
          );
        }

        if (block.kind === 'ul') {
          return (
            <ul key={blockKey} className="list-disc space-y-2 pl-6 marker:text-sky-400">
              {block.items.map((item, itemIdx) => (
                <li key={`${blockKey}-li-${itemIdx}`}>
                  {renderInline(item, `${blockKey}-li-${itemIdx}`)}
                </li>
              ))}
            </ul>
          );
        }

        if (block.kind === 'ol') {
          return (
            <ol key={blockKey} className="list-decimal space-y-2 pl-6 marker:text-sky-400">
              {block.items.map((item, itemIdx) => (
                <li key={`${blockKey}-oli-${itemIdx}`}>
                  {renderInline(item, `${blockKey}-oli-${itemIdx}`)}
                </li>
              ))}
            </ol>
          );
        }

        return (
          <p key={blockKey} className="leading-relaxed text-[#E2E8F0]">
            {renderInline(block.text, blockKey)}
          </p>
        );
      })}
    </div>
  );
}
