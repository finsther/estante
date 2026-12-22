import {and, count, eq, max, sql} from 'drizzle-orm';
import {alias} from 'drizzle-orm/sqlite-core';
import {basename} from 'node:path';
import {
  gameMetadataSchema,
  type GameSummary,
  type MetadataProviderId,
  type Playtime,
} from '../../../shared/model/game';
import {
  gameInformationEditsSchema,
  withEdits,
  type GameInformation,
} from '../../../shared/model/game-information';
import {savedImageUrl} from '../../../shared/contract/saved-image-url';
import type {GameLaunchDetails} from '../../ports/game-launcher';
import type {GameRepository, LocalGameEntry, NewLocalGame} from '../../ports/game-repository';
import type {EstanteDatabase, EstanteTransaction} from './open-database';
import {gameEdits, gameImages, gameLaunch, games, playSessions, providerData} from './schema';

// The provider's banner, the chosen banner and the cover come from the same table, joined once for each.
const chosenBannerImages = alias(gameImages, 'chosen_banner_images');
const coverImages = alias(gameImages, 'cover_images');

function savedImageUrlOf(fileName: string | null): string | null {
  return fileName === null ? null : savedImageUrl(fileName);
}

const LOCAL_STORE = 'local';
const SHOWN_METADATA_PROVIDER: MetadataProviderId = 'rawg';
const NOT_PLAYED_YET: Playtime = {
  totalMilliseconds: 0,
  sessionCount: 0,
  lastPlayedAt: null,
  lastSessionMilliseconds: null,
};

export class SqliteGameRepository implements GameRepository {
  private readonly nameOrder = new Intl.Collator(undefined, {numeric: true, sensitivity: 'base'});

  constructor(private readonly database: EstanteDatabase) {}

  list(): GameSummary[] {
    const playtimeByGame = this.playtimeByGame();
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
          chosenBannerFileName: chosenBannerImages.fileName,
          coverFileName: coverImages.fileName,
          storedEdits: gameEdits.edits,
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
        .leftJoin(
          chosenBannerImages,
          and(eq(chosenBannerImages.gameId, games.id), eq(chosenBannerImages.kind, 'chosenBanner')),
        )
        .leftJoin(coverImages, and(eq(coverImages.gameId, games.id), eq(coverImages.kind, 'cover')))
        .leftJoin(gameEdits, eq(gameEdits.gameId, games.id))
        .where(eq(games.isHidden, false))
        .all()
        .map(
          ({
            storedMetadata,
            providerGameId,
            bannerFileName,
            chosenBannerFileName,
            coverFileName,
            storedEdits,
            ...game
          }) => {
            // Metadata saved by an older version may not fit today's shape; the game still shows by its folder name.
            const storedGameMetadata = gameMetadataSchema
              .nullable()
              .catch(null)
              .parse(storedMetadata);
            const providerGame =
              storedGameMetadata === null || providerGameId === null
                ? null
                : {...storedGameMetadata, providerGameId};
            const originalInformation: GameInformation = {
              name: providerGame?.name ?? basename(game.gameFolderPath),
              genres: providerGame?.genres ?? [],
              developers: providerGame?.developers ?? [],
              releaseYear: providerGame?.releaseYear ?? null,
              description: providerGame?.description ?? null,
            };
            return {
              ...game,
              ...withEdits(
                originalInformation,
                gameInformationEditsSchema.catch({}).parse(storedEdits ?? {}),
              ),
              originalInformation,
              metadata: providerGame && {
                provider: providerGame.provider,
                rating: providerGame.rating,
                providerGameId: providerGame.providerGameId,
              },
              // The banner the user chose wins over the provider's.
              bannerUrl: savedImageUrlOf(chosenBannerFileName ?? bannerFileName),
              isBannerChosen: chosenBannerFileName !== null,
              hasProviderBanner: bannerFileName !== null,
              coverUrl: savedImageUrlOf(coverFileName),
              playtime: playtimeByGame.get(game.id) ?? NOT_PLAYED_YET,
            };
          },
        )
        .toSorted((first, second) => this.nameOrder.compare(first.name, second.name))
    );
  }

  private playtimeByGame(): Map<number, Playtime> {
    const sessionLength = sql<number>`${playSessions.endedAt} - ${playSessions.startedAt}`;
    const rows = this.database
      .select({
        gameId: playSessions.gameId,
        totalMilliseconds: sql<number>`sum(${sessionLength})`,
        sessionCount: count(),
        lastPlayedAt: max(playSessions.endedAt),
        // SQLite takes bare columns from the row that max() picked, so this is the length of the last session.
        lastSessionMilliseconds: sessionLength,
      })
      .from(playSessions)
      .groupBy(playSessions.gameId)
      .all();
    return new Map(rows.map(({gameId, ...playtime}) => [gameId, playtime]));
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
