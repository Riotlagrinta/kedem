/**
 * Kédem — Moteur du Calendrier Liturgique Romain (100 % hors-ligne)
 * Calcul de Pâques selon Meeus/Butcher et déduction des temps, cycles et couleurs liturgiques.
 */

import type { LiturgicalColor, LiturgicalCycle, LiturgicalDay, LiturgicalSeason, WeekdayCycle } from './types.js';

const MS_PER_DAY = 86_400_000;

function makeUtcDate(year: number, month: number, day: number): Date {
  return new Date(Date.UTC(year, month - 1, day));
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * MS_PER_DAY);
}

function diffDays(later: Date, earlier: Date): number {
  return Math.round((later.getTime() - earlier.getTime()) / MS_PER_DAY);
}

export function formatIsoDate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Calcule le dimanche de Pâques grégorien via l'algorithme de Meeus/Butcher.
 */
export function getEasterDate(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return makeUtcDate(year, month, day);
}

/**
 * 1er dimanche de l'Avent : dimanche le plus proche du 30 novembre (entre le 27 nov. et le 3 déc.).
 */
export function getFirstSundayOfAdvent(year: number): Date {
  const nov30 = makeUtcDate(year, 11, 30);
  const dow = nov30.getUTCDay(); // 0 = dimanche
  const offset = dow <= 3 ? -dow : 7 - dow;
  return addDays(nov30, offset);
}

/**
 * Dimanche du Baptême du Seigneur (dimanche qui suit le 6 janvier, soit entre le 7 et le 13 janvier).
 */
export function getBaptismOfTheLord(year: number): Date {
  const jan6 = makeUtcDate(year, 1, 6);
  const dow = jan6.getUTCDay();
  const daysUntilSunday = dow === 0 ? 7 : 7 - dow;
  return addDays(jan6, daysUntilSunday);
}

export function getSundayCycle(liturgicalYear: number): LiturgicalCycle {
  const mod = liturgicalYear % 3;
  if (mod === 1) return 'A';
  if (mod === 2) return 'B';
  return 'C';
}

export function getWeekdayCycle(liturgicalYear: number): WeekdayCycle {
  return liturgicalYear % 2 === 1 ? 'I' : 'II';
}

/**
 * Calcule les métadonnées liturgiques romaines complètes pour une date civile donnée.
 */
export function getLiturgicalDay(inputDate: Date = new Date()): LiturgicalDay {
  const year = inputDate.getFullYear();
  const month = inputDate.getMonth() + 1;
  const day = inputDate.getDate();
  const current = makeUtcDate(year, month, day);
  const dow = current.getUTCDay();
  const isSunday = dow === 0;

  const adventCurrentYear = getFirstSundayOfAdvent(year);
  const liturgicalYear = current.getTime() >= adventCurrentYear.getTime() ? year + 1 : year;
  const sundayCycle = getSundayCycle(liturgicalYear);
  const weekdayCycle = getWeekdayCycle(liturgicalYear);

  const easter = getEasterDate(year);
  const ashWednesday = addDays(easter, -46);
  const palmSunday = addDays(easter, -7);
  const goodFriday = addDays(easter, -2);
  const pentecost = addDays(easter, 49);
  const christmas = makeUtcDate(year, 12, 25);
  const baptism = getBaptismOfTheLord(year);

  let season: LiturgicalSeason;
  let color: LiturgicalColor;
  let weekNumber = 1;
  let celebrationTitleFr = '';
  let celebrationTitleEn = '';
  let cycleKey = '';

  const curTime = current.getTime();

  if (curTime >= adventCurrentYear.getTime() && curTime < christmas.getTime()) {
    season = 'Avent';
    weekNumber = Math.floor(diffDays(current, adventCurrentYear) / 7) + 1;
    color = 'Violet';
    celebrationTitleFr = isSunday
      ? `${weekNumber}${weekNumber === 1 ? 'er' : 'e'} Dimanche de l'Avent`
      : `Férie de l'Avent (${weekNumber}e semaine)`;
    celebrationTitleEn = isSunday
      ? `${weekNumber}${weekNumber === 1 ? 'st' : weekNumber === 2 ? 'nd' : weekNumber === 3 ? 'rd' : 'th'} Sunday of Advent`
      : `Advent Weekday (Week ${weekNumber})`;
    cycleKey = isSunday ? `SUNDAY_${sundayCycle}_ADV_${weekNumber}` : `WEEKDAY_ADV_${weekNumber}_${dow}`;
  } else if (curTime >= christmas.getTime() || curTime <= baptism.getTime()) {
    season = 'Noël';
    color = 'Blanc';
    if (month === 12 && day === 25) {
      celebrationTitleFr = 'Nativité du Seigneur (Noël)';
      celebrationTitleEn = 'The Nativity of the Lord (Christmas)';
      cycleKey = 'FIXED_12_25';
    } else if (month === 1 && day === 1) {
      celebrationTitleFr = 'Sainte Marie, Mère de Dieu';
      celebrationTitleEn = 'Mary, Mother of God';
      cycleKey = 'FIXED_01_01';
    } else if (month === 1 && day === 6) {
      celebrationTitleFr = 'Épiphanie du Seigneur';
      celebrationTitleEn = 'Epiphany of the Lord';
      cycleKey = 'FIXED_01_06';
    } else if (curTime === baptism.getTime()) {
      celebrationTitleFr = 'Baptême du Seigneur';
      celebrationTitleEn = 'Baptism of the Lord';
      cycleKey = `BAPTISM_${sundayCycle}`;
    } else {
      celebrationTitleFr = 'Temps de Noël';
      celebrationTitleEn = 'Christmas Time';
      cycleKey = `CHRISTMAS_${month}_${day}`;
    }
  } else if (curTime >= ashWednesday.getTime() && curTime < easter.getTime()) {
    season = 'Carême';
    if (curTime === ashWednesday.getTime()) {
      weekNumber = 0;
      color = 'Violet';
      celebrationTitleFr = 'Mercredi des Cendres';
      celebrationTitleEn = 'Ash Wednesday';
      cycleKey = 'ASH_WEDNESDAY';
    } else if (curTime === palmSunday.getTime()) {
      weekNumber = 6;
      color = 'Rouge';
      celebrationTitleFr = 'Dimanche des Rameaux et de la Passion';
      celebrationTitleEn = 'Palm Sunday of the Passion';
      cycleKey = `PALM_SUNDAY_${sundayCycle}`;
    } else if (curTime === goodFriday.getTime()) {
      weekNumber = 6;
      color = 'Rouge';
      celebrationTitleFr = 'Vendredi Saint — Passion du Seigneur';
      celebrationTitleEn = 'Good Friday of the Lord’s Passion';
      cycleKey = 'GOOD_FRIDAY';
    } else {
      const firstSundayLent = addDays(easter, -42);
      weekNumber = curTime < firstSundayLent.getTime()
        ? 0
        : Math.floor(diffDays(current, firstSundayLent) / 7) + 1;
      color = 'Violet';
      celebrationTitleFr = isSunday
        ? `${weekNumber}${weekNumber === 1 ? 'er' : 'e'} Dimanche de Carême`
        : weekNumber === 6
          ? 'Semaine Sainte'
          : `Férie de Carême (${weekNumber}e semaine)`;
      celebrationTitleEn = isSunday
        ? `${weekNumber}${weekNumber === 1 ? 'st' : weekNumber === 2 ? 'nd' : weekNumber === 3 ? 'rd' : 'th'} Sunday of Lent`
        : weekNumber === 6
          ? 'Holy Week'
          : `Lenten Weekday (Week ${weekNumber})`;
      cycleKey = isSunday ? `SUNDAY_${sundayCycle}_LENT_${weekNumber}` : `WEEKDAY_LENT_${weekNumber}_${dow}`;
    }
  } else if (curTime >= easter.getTime() && curTime <= pentecost.getTime()) {
    season = 'Pâques';
    const daysFromEaster = diffDays(current, easter);
    weekNumber = Math.floor(daysFromEaster / 7) + 1;
    if (curTime === pentecost.getTime()) {
      color = 'Rouge';
      celebrationTitleFr = 'Dimanche de la Pentecôte';
      celebrationTitleEn = 'Pentecost Sunday';
      cycleKey = `PENTECOST_${sundayCycle}`;
    } else if (curTime === easter.getTime()) {
      color = 'Blanc';
      celebrationTitleFr = 'Dimanche de Pâques — Résurrection du Seigneur';
      celebrationTitleEn = 'Easter Sunday of the Resurrection';
      cycleKey = 'EASTER_SUNDAY';
    } else {
      color = 'Blanc';
      celebrationTitleFr = isSunday
        ? `${weekNumber}e Dimanche de Pâques`
        : `Temps Pascal (${weekNumber}e semaine)`;
      celebrationTitleEn = isSunday
        ? `${weekNumber}${weekNumber === 2 ? 'nd' : weekNumber === 3 ? 'rd' : 'th'} Sunday of Easter`
        : `Easter Weekday (Week ${weekNumber})`;
      cycleKey = isSunday ? `SUNDAY_${sundayCycle}_EASTER_${weekNumber}` : `WEEKDAY_EASTER_${weekNumber}_${dow}`;
    }
  } else {
    season = 'Ordinaire';
    color = 'Vert';
    if (curTime < ashWednesday.getTime()) {
      const mondayAfterBaptism = addDays(baptism, 1);
      weekNumber = Math.floor(diffDays(current, mondayAfterBaptism) / 7) + 1;
    } else {
      // Temps Ordinaire après la Pentecôte : compté à rebours depuis la semaine 34 (Christ-Roi)
      const christTheKing = addDays(adventCurrentYear, -7);
      const daysUntilChristKing = diffDays(christTheKing, current);
      const weeksBeforeEnd = Math.ceil(daysUntilChristKing / 7);
      weekNumber = Math.max(1, 34 - weeksBeforeEnd);
      if (isSunday && curTime === christTheKing.getTime()) {
        weekNumber = 34;
        color = 'Blanc';
      }
    }

    if (weekNumber === 34 && isSunday) {
      celebrationTitleFr = 'Le Christ, Roi de l’Univers';
      celebrationTitleEn = 'Our Lord Jesus Christ, King of the Universe';
      cycleKey = `SUNDAY_${sundayCycle}_ORD_34`;
    } else {
      celebrationTitleFr = isSunday
        ? `${weekNumber}e Dimanche du Temps Ordinaire`
        : `Temps Ordinaire (${weekNumber}e semaine)`;
      celebrationTitleEn = isSunday
        ? `${weekNumber}th Sunday in Ordinary Time`
        : `Ordinary Time (Week ${weekNumber})`;
      cycleKey = isSunday ? `SUNDAY_${sundayCycle}_ORD_${weekNumber}` : `WEEKDAY_${weekdayCycle}_ORD_${weekNumber}_${dow}`;
    }
  }

  return {
    isoDate: formatIsoDate(current),
    day,
    month,
    year,
    isSunday,
    sundayCycle,
    weekdayCycle,
    season,
    color,
    weekNumber,
    celebrationTitleFr,
    celebrationTitleEn,
    cycleKey,
  };
}
