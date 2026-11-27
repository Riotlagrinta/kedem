import { describe, expect, it } from 'vitest';
import {
  BOOK_BY_CODE,
  CATHOLIC_CANON,
  PSALM_MAPPINGS,
  hebrewToVulgatePsalm,
  normalizeBookCode,
  vulgateToHebrewPsalm,
} from '../canon.js';

describe('Canon catholique (73 livres)', () => {
  it('contient exactement 73 livres (46 AT + 27 NT) et 7 deutérocanoniques', () => {
    expect(CATHOLIC_CANON).toHaveLength(73);
    const ot = CATHOLIC_CANON.filter((b) => b.testament === 'Ancien');
    const nt = CATHOLIC_CANON.filter((b) => b.testament === 'Nouveau');
    const deutero = CATHOLIC_CANON.filter((b) => b.isDeuterocanonical);

    expect(ot).toHaveLength(46);
    expect(nt).toHaveLength(27);
    expect(deutero.map((b) => b.code)).toEqual(['TOB', 'JDT', '1MA', '2MA', 'WIS', 'SIR', 'BAR']);
  });

  it('normalise les codes USFM et alias historiques', () => {
    expect(normalizeBookCode('1SA')).toBe('1SA');
    expect(normalizeBookCode('Gal')).toBe('GAL');
    expect(normalizeBookCode('Apc')).toBe('REV');
    expect(normalizeBookCode('ESR')).toBe('EZR');
    expect(normalizeBookCode('INCONNU')).toBeNull();
    expect(BOOK_BY_CODE.get('TOB')?.nameFr).toBe('Tobie');
  });

  it('mappe correctement les Psaumes Vulgate ↔ Hébreu', () => {
    expect(PSALM_MAPPINGS).toHaveLength(150);
    expect(hebrewToVulgatePsalm(23)).toBe(22); // Le Seigneur est mon berger
    expect(hebrewToVulgatePsalm(51)).toBe(50); // Miserere
    expect(vulgateToHebrewPsalm(9)).toEqual([9, 10]);
    expect(vulgateToHebrewPsalm(113)).toEqual([114, 115]);
    expect(hebrewToVulgatePsalm(150)).toBe(150);
  });
});
