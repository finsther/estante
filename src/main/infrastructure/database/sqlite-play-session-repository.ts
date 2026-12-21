import {eq} from 'drizzle-orm';
import type {PlaySessionRepository} from '../../ports/play-session-repository';
import type {EstanteDatabase} from './open-database';
import {playSessions} from './schema';

export class SqlitePlaySessionRepository implements PlaySessionRepository {
  constructor(private readonly database: EstanteDatabase) {}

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
