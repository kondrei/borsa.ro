import { describe, expect, it } from 'vitest';
import {
  foldRomanianDiacritics,
  normalizeSearchQuery,
} from '../../src/modules/search/romanian-text.util.js';

describe('romanian-text.util', () => {
  it('folds modern comma-below and legacy cedilla Romanian diacritics', () => {
    expect(foldRomanianDiacritics('Borșa, Pârtia Olimpică, Țara Maramureșului')).toBe(
      'Borsa, Partia Olimpica, Tara Maramuresului',
    );
    expect(foldRomanianDiacritics('Borşa şi Ţara Însorită')).toBe('Borsa si Tara Insorita');
    expect(foldRomanianDiacritics('ĂÂÎȘȚŞŢ')).toBe('AAISTST');
  });

  it('normalizes whitespace and trims search queries', () => {
    expect(normalizeSearchQuery('   Pârtia   Olimpică\tBorșa  ')).toBe('Partia Olimpica Borsa');
  });
});
