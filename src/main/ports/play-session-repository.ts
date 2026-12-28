import type {PlaySession} from '../../shared/model/play-history';

export interface PlaySessionRepository {
  list(): PlaySession[];
  start(gameId: number, startedAt: Date, endedAt: Date): number;
  extend(sessionId: number, endedAt: Date): void;
}
