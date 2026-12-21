import type {Playtime} from '../../shared/model/game';

export const notPlayedYet: Playtime = {
  totalMilliseconds: 0,
  sessionCount: 0,
  lastPlayedAt: null,
  lastSessionMilliseconds: null,
};
