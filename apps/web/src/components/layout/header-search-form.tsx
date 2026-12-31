'use client';

import { Search } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent, type ReactNode } from 'react';
import type { ContentLocale } from '@/lib/i18n/config';
import { buildSearchPageHref } from '@/lib/search/query-params';

export interface HeaderSearchFormProps {
  readonly locale: ContentLocale;
  readonly placeholder: string;
}

/**
 * Single responsive search control in the Header:
 * - Mobile (`< md`): compact icon link to `/{locale}/cautare`
 * - Tablet/Desktop (`>= md`): interactive dark-glass form submitting to `/{locale}/cautare?q=...`
 */
export function HeaderSearchForm({
  locale,
  placeholder,
}: Readonly<HeaderSearchFormProps>): ReactNode {
  const router = useRouter();
  const [query, setQuery] = useState('');

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    router.push(buildSearchPageHref(locale, { q: query }));
  };

  return (
    <div className="order-1 flex items-center md:mx-auto md:w-full md:max-w-xs md:flex-1 lg:mx-0 lg:w-40 lg:flex-none xl:w-48">
      <Link
        href={`/${locale}/cautare`}
        aria-label={placeholder}
        className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-secondary transition-colors hover:bg-white/10 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)] md:hidden"
      >
        <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
      </Link>

      <form
        role="search"
        aria-label={placeholder}
        onSubmit={handleSubmit}
        className="hidden md:flex md:w-full md:items-center md:gap-2 md:rounded-xl md:px-3 md:h-9 alpine-glass"
      >
        <Search className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
        <span className="sr-only">{placeholder}</span>
        <input
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
          }}
          aria-label={placeholder}
          placeholder={placeholder}
          maxLength={120}
          className="w-full min-w-0 bg-transparent text-xs text-primary placeholder:text-muted focus:outline-none"
        />
      </form>
    </div>
  );
}
