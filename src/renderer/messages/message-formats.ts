import type {AchievementProgress} from '../../shared/model/achievement';

const millisecondsPerMinute = 60 * 1000;
const millisecondsPerDay = 24 * 60 * 60 * 1000;
const daysShownAsRelative = 6;

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

function daysBetween(earlier: Date, later: Date): number {
  return Math.round((startOfDay(later) - startOfDay(earlier)) / millisecondsPerDay);
}

// What every language writes the same way, except for its own numbers, dates and lists.
export function createMessageFormats(locale: string) {
  const pluralRules = new Intl.PluralRules(locale);
  const numberFormat = new Intl.NumberFormat(locale);
  const ratingFormat = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  const percentFormat = new Intl.NumberFormat(locale, {
    style: 'percent',
    maximumFractionDigits: 0,
  });
  const playerPercentFormat = new Intl.NumberFormat(locale, {
    style: 'percent',
    maximumFractionDigits: 1,
  });
  const listFormat = new Intl.ListFormat(locale, {style: 'long', type: 'conjunction'});
  const dateTimeFormat = new Intl.DateTimeFormat(locale, {dateStyle: 'medium', timeStyle: 'short'});
  const dateFormat = new Intl.DateTimeFormat(locale, {dateStyle: 'medium'});
  const longDayFormat = new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  const weekdayFormat = new Intl.DateTimeFormat(locale, {weekday: 'short'});
  const monthFormat = new Intl.DateTimeFormat(locale, {month: 'long', year: 'numeric'});
  const hourFormat = new Intl.NumberFormat(locale, {style: 'unit', unit: 'hour'});
  const timeFormat = new Intl.DateTimeFormat(locale, {hour: 'numeric', minute: '2-digit'});
  const relativeTimeFormat = new Intl.RelativeTimeFormat(locale, {numeric: 'auto'});
  const durationFormat = new Intl.DurationFormat(locale, {style: 'short'});

  function relativeDay(date: Date, now: Date): string {
    return relativeTimeFormat.format(-daysBetween(date, now), 'day');
  }

  return {
    numberFormat,
    ratingFormat,
    percentFormat,
    playerPercentFormat,
    listFormat,
    dateTimeFormat,
    dateFormat,
    longDayFormat,
    weekdayFormat,
    monthFormat,
    hourFormat,
    relativeDay,
    isOne: (count: number): boolean => pluralRules.select(count) === 'one',
    capitalized: (text: string): string => text.charAt(0).toLocaleUpperCase(locale) + text.slice(1),
    // Past a week, a date reads better than “23 days ago”.
    isShownAsRelative: (date: Date, now: Date): boolean =>
      daysBetween(date, now) <= daysShownAsRelative,
    duration: (milliseconds: number): string | undefined => {
      const minutes = Math.floor(milliseconds / millisecondsPerMinute);
      return minutes === 0
        ? undefined
        : durationFormat.format({hours: Math.floor(minutes / 60), minutes: minutes % 60});
    },
    // Rounded down, so only a game with every achievement reads 100%.
    achievementPercentage: ({achievedCount, totalCount}: AchievementProgress): string =>
      percentFormat.format(Math.floor((achievedCount / totalCount) * 100) / 100),
    clockTime: (now: Date): {time: string; dayPeriod: string | undefined} => {
      const parts = timeFormat.formatToParts(now);
      return {
        time: parts
          .filter(part => part.type !== 'dayPeriod')
          .map(part => part.value)
          .join('')
          .trim(),
        dayPeriod: parts.find(part => part.type === 'dayPeriod')?.value,
      };
    },
  };
}
