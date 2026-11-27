import { describe, expect, it } from 'vitest';
import { formatIsoDate, getEasterDate, getFirstSundayOfAdvent, getLiturgicalDay } from '../liturgy.js';

describe('Moteur liturgique romain (Meeus/Butcher)', () => {
  it('calcule exactement les dates de Pâques connues', () => {
    expect(formatIsoDate(getEasterDate(2024))).toBe('2024-03-31');
    expect(formatIsoDate(getEasterDate(2025))).toBe('2025-04-20');
    expect(formatIsoDate(getEasterDate(2026))).toBe('2026-04-05');
    expect(formatIsoDate(getEasterDate(2027))).toBe('2027-03-28');
  });

  it('calcule le 1er dimanche de l’Avent et bascule le cycle annuel', () => {
    expect(formatIsoDate(getFirstSundayOfAdvent(2025))).toBe('2025-11-30');
    expect(formatIsoDate(getFirstSundayOfAdvent(2026))).toBe('2026-11-29');

    const beforeAdvent = getLiturgicalDay(new Date(2026, 10, 22)); // 22 nov 2026 (Christ-Roi)
    expect(beforeAdvent.sundayCycle).toBe('A');
    expect(beforeAdvent.weekNumber).toBe(34);
    expect(beforeAdvent.color).toBe('Blanc');

    const advent1 = getLiturgicalDay(new Date(2026, 10, 29)); // 29 nov 2026
    expect(advent1.season).toBe('Avent');
    expect(advent1.sundayCycle).toBe('B');
    expect(advent1.color).toBe('Violet');
    expect(advent1.weekNumber).toBe(1);
  });

  it('détecte les temps forts (Cendres, Rameaux, Pâques, Pentecôte, Noël)', () => {
    // 2026 : Pâques le 5 avril -> Cendres le 18 février -> Pentecôte le 24 mai
    const ashWed = getLiturgicalDay(new Date(2026, 1, 18));
    expect(ashWed.season).toBe('Carême');
    expect(ashWed.cycleKey).toBe('ASH_WEDNESDAY');

    const palm = getLiturgicalDay(new Date(2026, 2, 29));
    expect(palm.color).toBe('Rouge');

    const pentecost = getLiturgicalDay(new Date(2026, 4, 24));
    expect(pentecost.season).toBe('Pâques');
    expect(pentecost.color).toBe('Rouge');

    const christmas = getLiturgicalDay(new Date(2026, 11, 25));
    expect(christmas.season).toBe('Noël');
    expect(christmas.color).toBe('Blanc');
    expect(christmas.cycleKey).toBe('FIXED_12_25');
  });
});
