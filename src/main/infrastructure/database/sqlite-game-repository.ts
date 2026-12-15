import {eq} from 'drizzle-orm';
import {basename} from 'node:path';
import type {GameSummary} from '../../../shared/model/game';
import type {GameLaunchDetails} from '../../ports/game-launcher';
import type {GameRepository, NewLocalGame} from '../../ports/game-repository';
import type {EstanteDatabase} from './open-database';
import {gameLaunch, games} from './schema';

const LOCAL_STORE = 'local';

export class SqliteGameRepository implements GameRepository {
  private readonly nameOrder = new Intl.Collator(undefined, {numeric: true, sensitivity: 'base'});

  constructor(private readonly database: EstanteDatabase) {}

  list(): GameSummary[] {
    return this.database
      .select({
        id: games.id,
        store: games.store,
        executablePath: gameLaunch.executablePath,
        gameFolderPath: gameLaunch.gameFolderPath,
        addedAt: games.addedAt,
      })
      .from(games)
      .innerJoin(gameLaunch, eq(gameLaunch.gameId, games.id))
      .where(eq(games.isHidden, false))
      .all()
      .map(game => ({...game, name: basename(game.gameFolderPath)}))
      .toSorted((first, second) => this.nameOrder.compare(first.name, second.name));
  }

  findLaunchDetails(gameId: number): GameLaunchDetails | undefined {
    return this.database
      .select({
        executablePath: gameLaunch.executablePath,
        gameFolderPath: gameLaunch.gameFolderPath,
      })
      .from(gameLaunch)
      .where(eq(gameLaunch.gameId, gameId))
      .get();
  }

  listLocalGameFolderPaths(): Set<string> {
    const localGames = this.database
      .select({storeGameId: games.storeGameId})
      .from(games)
      .where(eq(games.store, LOCAL_STORE))
      .all();
    return new Set(localGames.map(game => game.storeGameId));
  }

  addLocalGames(newGames: readonly NewLocalGame[]): void {
    this.database.transaction(transaction => {
      for (const newGame of newGames) {
        const {id} = transaction
          .insert(games)
          .values({
            store: LOCAL_STORE,
            storeGameId: newGame.gameFolderPath,
            libraryFolderId: newGame.libraryFolderId,
            addedAt: newGame.addedAt,
          })
          .returning({id: games.id})
          .get();
        transaction
          .insert(gameLaunch)
          .values({
            gameId: id,
            executablePath: newGame.executablePath,
            gameFolderPath: newGame.gameFolderPath,
          })
          .run();
      }
    });
  }
}
