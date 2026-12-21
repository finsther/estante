import {and, eq} from 'drizzle-orm';
import {basename} from 'node:path';
import {
  gameMetadataSchema,
  type GameSummary,
  type MetadataProviderId,
} from '../../../shared/model/game';
import {savedImageUrl} from '../../../shared/contract/saved-image-url';
import type {GameLaunchDetails} from '../../ports/game-launcher';
import type {GameRepository, LocalGameEntry, NewLocalGame} from '../../ports/game-repository';
import type {EstanteDatabase, EstanteTransaction} from './open-database';
import {gameImages, gameLaunch, games, providerData} from './schema';

const LOCAL_STORE = 'local';
const SHOWN_METADATA_PROVIDER: MetadataProviderId = 'rawg';

export class SqliteGameRepository implements GameRepository {
  private readonly nameOrder = new Intl.Collator(undefined, {numeric: true, sensitivity: 'base'});

  constructor(private readonly database: EstanteDatabase) {}

  list(): GameSummary[] {
    return (
      this.database
        .select({
          id: games.id,
          store: games.store,
          executablePath: gameLaunch.executablePath,
          gameFolderPath: gameLaunch.gameFolderPath,
          addedAt: games.addedAt,
          storedMetadata: providerData.metadata,
          providerGameId: providerData.providerGameId,
          bannerFileName: gameImages.fileName,
        })
        .from(games)
        .innerJoin(gameLaunch, eq(gameLaunch.gameId, games.id))
        .leftJoin(
          providerData,
          and(
            eq(providerData.gameId, games.id),
            eq(providerData.provider, SHOWN_METADATA_PROVIDER),
          ),
        )
        // A banner saved for an earlier match stays hidden until the current one is downloaded.
        .leftJoin(
          gameImages,
          and(
            eq(gameImages.gameId, games.id),
            eq(gameImages.kind, 'banner'),
            eq(gameImages.sourceUrl, providerData.bannerImageUrl),
          ),
        )
        .where(eq(games.isHidden, false))
        .all()
        .map(({storedMetadata, providerGameId, bannerFileName, ...game}) => {
          // Metadata saved by an older version may not fit today's shape; the game still shows by its folder name.
          const storedGameMetadata = gameMetadataSchema
            .nullable()
            .catch(null)
            .parse(storedMetadata);
          const metadata =
            storedGameMetadata === null || providerGameId === null
              ? null
              : {...storedGameMetadata, providerGameId};
          return {
            ...game,
            metadata,
            name: metadata?.name ?? basename(game.gameFolderPath),
            bannerUrl: bannerFileName === null ? null : savedImageUrl(bannerFileName),
          };
        })
        .toSorted((first, second) => this.nameOrder.compare(first.name, second.name))
    );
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

  findLocalGameByFolder(gameFolderPath: string): LocalGameEntry | undefined {
    return this.database
      .select({id: games.id, isHidden: games.isHidden})
      .from(games)
      .where(and(eq(games.store, LOCAL_STORE), eq(games.storeGameId, gameFolderPath)))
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

  addLocalGame(newGame: NewLocalGame): number {
    return this.database.transaction(transaction => insertLocalGame(transaction, newGame));
  }

  addLocalGames(newGames: readonly NewLocalGame[]): void {
    this.database.transaction(transaction => {
      for (const newGame of newGames) {
        insertLocalGame(transaction, newGame);
      }
    });
  }

  changeExecutable(gameId: number, executablePath: string): boolean {
    const {changes} = this.database
      .update(gameLaunch)
      .set({executablePath})
      .where(eq(gameLaunch.gameId, gameId))
      .run();
    return changes > 0;
  }

  setHidden(gameId: number, isHidden: boolean): boolean {
    const {changes} = this.database.update(games).set({isHidden}).where(eq(games.id, gameId)).run();
    return changes > 0;
  }
}

function insertLocalGame(transaction: EstanteTransaction, newGame: NewLocalGame): number {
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
  return id;
}
