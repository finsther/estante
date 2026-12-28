import {describe, expect, it} from 'vitest';
import {
  daysOf,
  nextPeriod,
  periodContaining,
  previousPeriod,
  sameElapsedPart,
} from './play-periods';

// A Monday.
const now = new Date(2026, 11, 28, 18, 30);

describe('periodContaining', () => {
  it('starts weeks on Monday', () => {
    const week = {
      kind: 'week',
      start: new Date(2026, 11, 28),
      end: new Date(2027, 0, 4),
    };

    expect(periodContaining('week', now)).toEqual(week);
    expect(periodContaining('week', new Date(2027, 0, 3, 23, 59))).toEqual(week);
  });

  it('covers every day of a month', () => {
    expect(daysOf(periodContaining('month', new Date(2028, 1, 10)))).toHaveLength(29);
  });
});

describe('previousPeriod and nextPeriod', () => {
  it.each(['week', 'month'] as const)('move one %s back and forth', kind => {
    const period = periodContaining(kind, now);

    expect(nextPeriod(previousPeriod(period))).toEqual(period);
    expect(previousPeriod(period).end).toEqual(period.start);
  });
});

describe('sameElapsedPart', () => {
  it('takes the previous week up to the same day and time', () => {
    expect(sameElapsedPart(periodContaining('week', now), now)).toMatchObject({
      start: new Date(2026, 11, 21),
      end: new Date(2026, 11, 21, 18, 30),
    });
  });

  it('takes the whole previous period once this one is over', () => {
    const lastWeek = previousPeriod(periodContaining('week', now));

    expect(sameElapsedPart(lastWeek, now)).toEqual(previousPeriod(lastWeek));
  });

  it('ends with the previous month when that one is shorter', () => {
    const endOfMarch = new Date(2026, 2, 31, 12);

    expect(sameElapsedPart(periodContaining('month', endOfMarch), endOfMarch)).toMatchObject({
      start: new Date(2026, 1, 1),
      end: new Date(2026, 2, 1),
    });
  });
});
