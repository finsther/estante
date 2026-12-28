import {describe, expect, it} from 'vitest';
import {englishMessages} from './en-US';

const now = new Date(2026, 11, 28, 11, 6);
const hourInMilliseconds = 60 * 60 * 1000;

describe('englishMessages', () => {
  it('tells when a game was last played', () => {
    const playtime = {
      lastPlayedAt: new Date(2026, 11, 27, 20, 0),
      lastSessionMilliseconds: hourInMilliseconds,
      totalMilliseconds: 5 * hourInMilliseconds,
      sessionCount: 1,
    };
    const {lastPlayed} = englishMessages.home;

    expect(lastPlayed(playtime, now)).toBe('Played yesterday · session: 1 hr');
    expect(
      lastPlayed({...playtime, sessionCount: 3, lastPlayedAt: new Date(2026, 10, 2)}, now),
    ).toBe('Played on Nov 2, 2026 · session: 1 hr · total: 5 hr');
  });

  it('writes the time and the counts as English does', () => {
    expect(englishMessages.home.clockTime(now)).toEqual({time: '11:06', dayPeriod: 'AM'});
    expect(englishMessages.library.gameCount(1)).toBe('1 game');
    expect(englishMessages.library.gameCount(1200)).toBe('1,200 games');
    expect(englishMessages.gameMetadata.genreList(['Action', 'RPG', 'Indie'])).toBe(
      'Action, RPG, and Indie',
    );
  });
});
