import type {PlaySession} from '../../../shared/model/play-history';

interface TimeSpan {
  readonly start: Date;
  readonly end: Date;
}

// The part of a session that falls inside a day or a period.
export interface PlayedTime {
  readonly gameId: number;
  readonly milliseconds: number;
}

export interface RankedGame {
  readonly gameId: number;
  readonly milliseconds: number;
  readonly sessionCount: number;
}

export function sessionsWithin(
  sessions: readonly PlaySession[],
  {start, end}: TimeSpan,
): PlaySession[] {
  return sessions.filter(({startedAt, endedAt}) => startedAt < end && endedAt > start);
}

export function playedTimesWithin(
  sessions: readonly PlaySession[],
  timeSpan: TimeSpan,
): PlayedTime[] {
  const {start, end} = timeSpan;
  return sessionsWithin(sessions, timeSpan).map(({gameId, startedAt, endedAt}) => ({
    gameId,
    milliseconds:
      Math.min(endedAt.getTime(), end.getTime()) - Math.max(startedAt.getTime(), start.getTime()),
  }));
}

export function totalPlayed(playedTimes: readonly PlayedTime[]): number {
  return playedTimes.reduce((total, {milliseconds}) => total + milliseconds, 0);
}

export function longestPlayed(playedTimes: readonly PlayedTime[]): number {
  return Math.max(0, ...playedTimes.map(({milliseconds}) => milliseconds));
}

export function rankGames(playedTimes: readonly PlayedTime[]): RankedGame[] {
  const gamesById = new Map<number, RankedGame>();
  for (const {gameId, milliseconds} of playedTimes) {
    const game = gamesById.get(gameId);
    gamesById.set(gameId, {
      gameId,
      milliseconds: (game?.milliseconds ?? 0) + milliseconds,
      sessionCount: (game?.sessionCount ?? 0) + 1,
    });
  }
  return [...gamesById.values()].toSorted(
    (first, second) => second.milliseconds - first.milliseconds,
  );
}

const millisecondsPerHour = 60 * 60 * 1000;
const hoursBetweenMarks = [1, 2, 4, 6];
const maximumMarkCount = 4;

export interface ChartScale {
  readonly topMilliseconds: number;
  readonly markedHours: readonly number[];
}

// The marks stay few enough to read, whether the busiest day has one hour or all twenty-four.
export function chartScale(highestMilliseconds: number): ChartScale {
  const highestHours = highestMilliseconds / millisecondsPerHour;
  const markStep = hoursBetweenMarks.find(step => highestHours <= step * maximumMarkCount) ?? 6;
  const markCount = Math.max(1, Math.ceil(highestHours / markStep));
  return {
    topMilliseconds: markCount * markStep * millisecondsPerHour,
    markedHours: [...new Array<undefined>(markCount + 1).keys()].map(index => index * markStep),
  };
}
