const ROMANIAN_DIACRITIC_MAP: Readonly<Record<string, string>> = {
  ă: 'a',
  â: 'a',
  î: 'i',
  ș: 's',
  ț: 't',
  ş: 's',
  ţ: 't',
  Ă: 'A',
  Â: 'A',
  Î: 'I',
  Ș: 'S',
  Ț: 'T',
  Ş: 'S',
  Ţ: 'T',
};

const ROMANIAN_DIACRITIC_REGEX = /[ăâîșțşţĂÂÎȘȚŞŢ]/g;

export function foldRomanianDiacritics(input: string): string {
  return input.replace(ROMANIAN_DIACRITIC_REGEX, (char) => ROMANIAN_DIACRITIC_MAP[char] ?? char);
}

export function normalizeSearchQuery(rawQuery: string): string {
  return foldRomanianDiacritics(rawQuery).replace(/\s+/g, ' ').trim();
}
