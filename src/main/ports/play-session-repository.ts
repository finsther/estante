export interface PlaySessionRepository {
  start(gameId: number, startedAt: Date, endedAt: Date): number;
  extend(sessionId: number, endedAt: Date): void;
}
