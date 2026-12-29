import {asc, eq, gte} from 'drizzle-orm';
import type {PlaySession} from '../../../shared/model/play-history';
import type {PlaySessionRepository} from '../../ports/play-session-repository';
import type {EstanteDatabase} from './open-database';
import {playSessions} from './schema';

// Earlier versions could save a session backwards when the computer's clock was set back during it.
export const endsAfterItStarts = gte(playSessions.endedAt, playSessions.startedAt);

export class SqlitePlaySessionRepository implements PlaySessionRepository {
  constructor(private readonly database: EstanteDatabase) {}

  list(): PlaySession[] {
    return this.database
      .select({
        gameId: playSessions.gameId,
        startedAt: playSessions.startedAt,
        endedAt: playSessions.endedAt,
      })
      .from(playSessions)
      .where(endsAfterItStarts)
      .orderBy(asc(playSessions.startedAt))
      .all();
  }

  start(gameId: number, startedAt: Date, endedAt: Date): number {
    const {id} = this.database
      .insert(playSessions)
      .values({gameId, startedAt, endedAt})
      .returning({id: playSessions.id})
      .get();
    return id;
  }

  extend(sessionId: number, endedAt: Date): void {
    this.database.update(playSessions).set({endedAt}).where(eq(playSessions.id, sessionId)).run();
  }
}
