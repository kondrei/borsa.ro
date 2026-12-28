import type { ContentLocale } from './config';
import { resolveLocale } from './config';
import { enDictionary } from './dictionaries/en';
import { itDictionary } from './dictionaries/it';
import { roDictionary, type ShellDictionary } from './dictionaries/ro';

const DICTIONARIES: Record<ContentLocale, ShellDictionary> = {
  ro: roDictionary,
  en: enDictionary,
  it: itDictionary,
};

export function getDictionary(locale: string | null | undefined): ShellDictionary {
  const resolved = resolveLocale(locale);
  return DICTIONARIES[resolved];
}

export type { ShellDictionary };
