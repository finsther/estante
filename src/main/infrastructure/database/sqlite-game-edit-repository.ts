import {eq} from 'drizzle-orm';
import type {GameInformationEdits} from '../../../shared/model/game-information';
import type {GameEditRepository} from '../../ports/game-edit-repository';
import type {EstanteDatabase} from './open-database';
import {gameEdits} from './schema';

export class SqliteGameEditRepository implements GameEditRepository {
  constructor(private readonly database: EstanteDatabase) {}

  save(gameId: number, edits: GameInformationEdits): void {
    this.database
      .insert(gameEdits)
      .values({gameId, edits})
      .onConflictDoUpdate({target: gameEdits.gameId, set: {edits}})
      .run();
  }

  remove(gameId: number): void {
    this.database.delete(gameEdits).where(eq(gameEdits.gameId, gameId)).run();
  }
}
