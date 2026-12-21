import { Season, SeasonalStatus, SeasonWindow } from '../../../shared/types';
import { getConfig } from '../config/configStore';

const TIME_ZONE = 'Europe/Berlin';
const CHRISTMAS_START = '12-17';
const CHRISTMAS_END = '12-27';
const NEW_YEAR_START = '12-30';
const DAY_MS = 24 * 60 * 60 * 1000;

// en-CA formats as YYYY-MM-DD, so dates compare correctly as plain strings.
function berlinDate(now: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(now);
}

function isoDate(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

// Anonymous Gregorian algorithm (Meeus/Jones/Butcher).
export function easterSunday(year: number): string {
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
  return isoDate(year, month, day);
}

// Working days are Monday–Friday; 1 January (Neujahr) is a public holiday
// and never counts, even on a weekday.
function secondWorkingDayOfJanuary(year: number): string {
  let count = 0;
  for (let day = 2; ; day++) {
    const date = isoDate(year, 1, day);
    const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
    if (weekday >= 1 && weekday <= 5 && ++count === 2) return date;
  }
}

// Keyed by the year the window starts in; the New Year window ends in the
// following year.
function windowForYear(season: Season, year: number): SeasonWindow {
  if (season === 'christmas') {
    return { start: `${year}-${CHRISTMAS_START}`, end: `${year}-${CHRISTMAS_END}` };
  }
  if (season === 'newyear') {
    return { start: `${year}-${NEW_YEAR_START}`, end: secondWorkingDayOfJanuary(year + 1) };
  }
  // One week before the Easter holidays (Good Friday) through Easter Monday.
  const easter = easterSunday(year);
  return { start: addDays(easter, -2 - 7), end: addDays(easter, 1) };
}

function currentOrNextWindow(season: Season, today: string): SeasonWindow {
  const year = Number(today.slice(0, 4));
  for (const startYear of [year - 1, year]) {
    const window = windowForYear(season, startYear);
    if (today <= window.end) return window;
  }
  return windowForYear(season, year + 1);
}

function isWithin(today: string, window: SeasonWindow): boolean {
  return today >= window.start && today <= window.end;
}

export function getSeasonalStatus(now = new Date()): SeasonalStatus {
  const { autoEnabled, manualSeason } = getConfig().seasonal;
  const today = berlinDate(now);
  const windows: Record<Season, SeasonWindow> = {
    christmas: currentOrNextWindow('christmas', today),
    newyear: currentOrNextWindow('newyear', today),
    easter: currentOrNextWindow('easter', today),
  };

  let activeSeason: Season | null = null;
  let activeSource: SeasonalStatus['activeSource'] = null;
  if (manualSeason !== 'none') {
    activeSeason = manualSeason;
    activeSource = 'manual';
  } else if (autoEnabled) {
    const running = (Object.keys(windows) as Season[]).find((s) => isWithin(today, windows[s]));
    if (running) {
      activeSeason = running;
      activeSource = 'automatic';
    }
  }

  return { autoEnabled, manualSeason, activeSeason, activeSource, windows };
}
