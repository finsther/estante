export const periodKinds = ['week', 'month'] as const;
export type PeriodKind = (typeof periodKinds)[number];

export interface Period {
  readonly kind: PeriodKind;
  readonly start: Date;
  // The first moment after the period.
  readonly end: Date;
}

const daysPerWeek = 7;

// Counting on the calendar instead of adding hours keeps days right when the clocks change.
export function addDays(date: Date, dayCount: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + dayCount);
}

function daysSinceMonday(date: Date): number {
  return (date.getDay() + daysPerWeek - 1) % daysPerWeek;
}

export function periodContaining(kind: PeriodKind, date: Date): Period {
  if (kind === 'week') {
    const start = addDays(date, -daysSinceMonday(date));
    return {kind, start, end: addDays(start, daysPerWeek)};
  }
  return {
    kind,
    start: new Date(date.getFullYear(), date.getMonth(), 1),
    end: new Date(date.getFullYear(), date.getMonth() + 1, 1),
  };
}

export function previousPeriod({kind, start}: Period): Period {
  return periodContaining(kind, addDays(start, -1));
}

export function nextPeriod({kind, end}: Period): Period {
  return periodContaining(kind, end);
}

export function daysOf({start, end}: Period): Date[] {
  const days: Date[] = [];
  for (let day = start; day < end; day = addDays(day, 1)) {
    days.push(day);
  }
  return days;
}

// The part of the previous period that had passed by the same day and time as now in this one.
export function sameElapsedPart(period: Period, now: Date): Period {
  const previous = previousPeriod(period);
  if (now >= period.end) {
    return previous;
  }
  const elapsedDayCount = daysOf(period).filter(day => day <= now).length - 1;
  const sameMoment = addDays(previous.start, elapsedDayCount);
  sameMoment.setHours(now.getHours(), now.getMinutes(), now.getSeconds());
  return {...previous, end: sameMoment < previous.end ? sameMoment : previous.end};
}
