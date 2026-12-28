import {describe, expect, it} from 'vitest';
import {
  chartScale,
  longestPlayed,
  playedTimesWithin,
  rankGames,
  totalPlayed,
} from './play-statistics';

const hour = 60 * 60 * 1000;
const celesteId = 7;
const hadesId = 9;

const monday = {start: new Date(2026, 11, 21), end: new Date(2026, 11, 22)};
const tuesday = {start: new Date(2026, 11, 22), end: new Date(2026, 11, 23)};
const bothDays = {start: monday.start, end: tuesday.end};

const sessions = [
  {
    gameId: celesteId,
    startedAt: new Date(2026, 11, 21, 10),
    endedAt: new Date(2026, 11, 21, 12),
  },
  // Crosses midnight.
  {
    gameId: hadesId,
    startedAt: new Date(2026, 11, 21, 23),
    endedAt: new Date(2026, 11, 22, 2),
  },
  {
    gameId: celesteId,
    startedAt: new Date(2026, 11, 22, 20),
    endedAt: new Date(2026, 11, 22, 22),
  },
];

describe('playedTimesWithin', () => {
  it('splits a session that crosses midnight between both days', () => {
    expect(playedTimesWithin(sessions, monday)).toEqual([
      {gameId: celesteId, milliseconds: 2 * hour},
      {gameId: hadesId, milliseconds: hour},
    ]);
    expect(totalPlayed(playedTimesWithin(sessions, tuesday))).toBe(4 * hour);
  });

  it('keeps that session whole in a period with both days', () => {
    const playedTimes = playedTimesWithin(sessions, bothDays);

    expect(playedTimes).toHaveLength(3);
    expect(longestPlayed(playedTimes)).toBe(3 * hour);
  });
});

describe('rankGames', () => {
  it('adds up the sessions of each game and puts the most played first', () => {
    expect(rankGames(playedTimesWithin(sessions, bothDays))).toEqual([
      {gameId: celesteId, milliseconds: 4 * hour, sessionCount: 2},
      {gameId: hadesId, milliseconds: 3 * hour, sessionCount: 1},
    ]);
  });
});

describe('chartScale', () => {
  it.each([
    [0, [0, 1]],
    [2.5, [0, 1, 2, 3]],
    [4, [0, 1, 2, 3, 4]],
    [4.5, [0, 2, 4, 6]],
    [10, [0, 4, 8, 12]],
    [24, [0, 6, 12, 18, 24]],
  ])('marks a day of %d hours at %j', (highestHours, markedHours) => {
    const scale = chartScale(highestHours * hour);

    expect(scale.markedHours).toEqual(markedHours);
    expect(scale.topMilliseconds).toBe((markedHours.at(-1) ?? 0) * hour);
  });
});
