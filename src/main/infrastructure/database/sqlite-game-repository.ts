import {and, count, eq, inArray, isNotNull, isNull, max, or, sql, type SQL} from 'drizzle-orm';
import {alias} from 'drizzle-orm/sqlite-core';
import {basename} from 'node:path';
import {
  gameMetadataSchema,
  onlineStores,
  type GameSummary,
  type MetadataProviderId,
  type OnlineStore,
  type Playtime,
} from '../../../shared/model/game';
import type {AchievementProgress} from '../../../shared/model/achievement';
import {
  gameInformationEditsSchema,
  withEdits,
  type GameInformation,
} from '../../../shared/model/game-information';
import type {PlayedGame} from '../../../shared/model/play-history';
import {savedImageUrl} from '../../../shared/contract/saved-image-url';
import type {GameLaunchDetails} from '../../ports/game-launcher';
import type {
  GameRepository,
  KnownStoreGame,
  LocalGameEntry,
  NewLocalGame,
  StoreGameChanges,
} from '../../ports/game-repository';
import type {InstalledStoreGame} from '../../ports/store-library';
import type {EstanteDatabase, EstanteTransaction} from './open-database';
import {endsAfterItStarts} from './sqlite-play-session-repository';
import {
  achievements,
  gameEdits,
  coverSearches,
  gameImages,
  gameLaunch,
  games,
  playSessions,
  providerData,
} from './schema';

// The providers' images and the chosen ones come from the same table, joined once for each.
const chosenBannerImages = alias(gameImages, 'chosen_banner_images');
const chosenCoverImages = alias(gameImages, 'chosen_cover_images');
const providerCoverImages = alias(gameImages, 'provider_cover_images');

function savedImageUrlOf(fileName: string | null): string | null {
  return fileName === null ? null : savedImageUrl(fileName);
}

const LOCAL_STORE = 'local';
const localGameColumns = {
  id: games.id,
  gameFolderPath: games.storeGameId,
  isHidden: games.isHidden,
  isInstalled: games.isInstalled,
};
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
    return this.listMatching(and(eq(games.isHidden, false), eq(games.isInstalled, true)));
  }

  listPlayed(): PlayedGame[] {
    const playedGameIds = this.database.select({id: playSessions.gameId}).from(playSessions);
    return this.listMatching(inArray(games.id, playedGameIds)).map(
      ({id, name, coverUrl, bannerUrl}) => ({id, name, coverUrl, bannerUrl}),
    );
  }

  private listMatching(condition: SQL | undefined): GameSummary[] {
    const playtimeByGame = this.playtimeByGame();
    const achievementProgressByGame = this.achievementProgressByGame();
    return (
      this.database
        .select({
          id: games.id,
          store: games.store,
          storeName: games.storeName,
          executablePath: gameLaunch.executablePath,
          savedLaunchArguments: gameLaunch.launchArguments,
          gameFolderPath: gameLaunch.gameFolderPath,
          addedAt: games.addedAt,
          isFavorite: games.isFavorite,
          storedMetadata: providerData.metadata,
          providerGameId: providerData.providerGameId,
          bannerFileName: gameImages.fileName,
          chosenBannerFileName: chosenBannerImages.fileName,
          chosenCoverFileName: chosenCoverImages.fileName,
          providerCoverFileName: providerCoverImages.fileName,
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
        // An image saved for an earlier match stays hidden until the current one is downloaded.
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
        .leftJoin(
          chosenCoverImages,
          and(eq(chosenCoverImages.gameId, games.id), eq(chosenCoverImages.kind, 'cover')),
        )
        .leftJoin(coverSearches, eq(coverSearches.gameId, games.id))
        .leftJoin(
          providerCoverImages,
          and(
            eq(providerCoverImages.gameId, games.id),
            eq(providerCoverImages.kind, 'providerCover'),
            eq(providerCoverImages.sourceUrl, coverSearches.imageUrl),
          ),
        )
        .leftJoin(gameEdits, eq(gameEdits.gameId, games.id))
        .where(condition)
        .all()
        .map(
          ({
            storedMetadata,
            providerGameId,
            bannerFileName,
            chosenBannerFileName,
            chosenCoverFileName,
            providerCoverFileName,
            storeName,
            storedEdits,
            savedLaunchArguments,
            ...game
          }) => {
            // Metadata saved by an older version may not fit today's shape; the game still shows by its own name.
            const storedGameMetadata = gameMetadataSchema
              .nullable()
              .catch(null)
              .parse(storedMetadata);
            const providerGame =
              storedGameMetadata === null || providerGameId === null
                ? null
                : {...storedGameMetadata, providerGameId};
            const originalInformation: GameInformation = {
              name: providerGame?.name ?? storeName ?? basename(game.gameFolderPath),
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
              launchArguments: game.executablePath === null ? null : savedLaunchArguments,
              metadata: providerGame && {
                provider: providerGame.provider,
                rating: providerGame.rating,
                providerGameId: providerGame.providerGameId,
              },
              // The images the user chose win over the providers'.
              bannerUrl: savedImageUrlOf(chosenBannerFileName ?? bannerFileName),
              isBannerChosen: chosenBannerFileName !== null,
              hasProviderBanner: bannerFileName !== null,
              coverUrl: savedImageUrlOf(chosenCoverFileName ?? providerCoverFileName),
              isCoverChosen: chosenCoverFileName !== null,
              hasProviderCover: providerCoverFileName !== null,
              playtime: playtimeByGame.get(game.id) ?? NOT_PLAYED_YET,
              achievementProgress: achievementProgressByGame.get(game.id) ?? null,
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
      .where(endsAfterItStarts)
      .groupBy(playSessions.gameId)
      .all();
    return new Map(rows.map(({gameId, ...playtime}) => [gameId, playtime]));
  }

  private achievementProgressByGame(): Map<number, AchievementProgress> {
    const isAchieved = or(isNotNull(achievements.markedAt), achievements.isUnlockedInSteam);
    const rows = this.database
      .select({
        gameId: achievements.gameId,
        achievedCount: sql<number>`count(*) filter (where ${isAchieved})`,
        totalCount: count(),
      })
      .from(achievements)
      .groupBy(achievements.gameId)
      .all();
    return new Map(rows.map(({gameId, ...progress}) => [gameId, progress]));
  }

  findLaunchDetails(gameId: number): GameLaunchDetails | undefined {
    const launch = this.database
      .select({
        store: games.store,
        storeGameId: games.storeGameId,
        executablePath: gameLaunch.executablePath,
        launchArguments: gameLaunch.launchArguments,
        gameFolderPath: gameLaunch.gameFolderPath,
      })
      .from(gameLaunch)
      .innerJoin(games, eq(games.id, gameLaunch.gameId))
      .where(eq(gameLaunch.gameId, gameId))
      .get();
    if (launch === undefined) {
      return undefined;
    }
    const {store, storeGameId, executablePath, launchArguments, gameFolderPath} = launch;
    if (store !== LOCAL_STORE) {
      return {store, storeGameId, gameFolderPath};
    }
    return executablePath === null
      ? undefined
      : {store, executablePath, launchArguments, gameFolderPath};
  }

  findLocalGameByFolder(gameFolderPath: string): LocalGameEntry | undefined {
    return this.database
      .select(localGameColumns)
      .from(games)
      .where(and(eq(games.store, LOCAL_STORE), eq(games.storeGameId, gameFolderPath)))
      .get();
  }

  findLocalGameByExecutable(executablePath: string): LocalGameEntry | undefined {
    return this.database
      .select(localGameColumns)
      .from(games)
      .innerJoin(gameLaunch, eq(gameLaunch.gameId, games.id))
      .where(
        and(
          eq(games.store, LOCAL_STORE),
          or(eq(gameLaunch.executablePath, executablePath), eq(games.storeGameId, executablePath)),
        ),
      )
      .get();
  }

  listLocalGames(): LocalGameEntry[] {
    return this.database
      .select(localGameColumns)
      .from(games)
      .where(eq(games.store, LOCAL_STORE))
      .all();
  }

  listStoreGames(): KnownStoreGame[] {
    return this.database
      .select({
        id: games.id,
        store: games.store,
        storeGameId: games.storeGameId,
        storeName: games.storeName,
        gameFolderPath: gameLaunch.gameFolderPath,
        isHidden: games.isHidden,
        isInstalled: games.isInstalled,
      })
      .from(games)
      .innerJoin(gameLaunch, eq(gameLaunch.gameId, games.id))
      .where(inArray(games.store, onlineStores))
      .all()
      .flatMap(({store, storeName, ...game}) =>
        store === LOCAL_STORE
          ? []
          : [{...game, store, name: storeName ?? basename(game.gameFolderPath)}],
      );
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

  bringBackLocalGames(gameIds: readonly number[], libraryFolderId: number | null): void {
    this.database
      .update(games)
      .set({isInstalled: true, libraryFolderId})
      .where(inArray(games.id, [...gameIds]))
      .run();
  }

  saveStoreGames({
    store,
    newGames,
    updatedGames,
    uninstalledGameIds,
    addedAt,
  }: StoreGameChanges): void {
    this.database.transaction(transaction => {
      for (const newGame of newGames) {
        insertStoreGame(transaction, store, newGame, addedAt);
      }
      for (const {gameId, storeGameId, name, gameFolderPath} of updatedGames) {
        transaction
          .update(games)
          .set({
            store,
            storeGameId,
            storeName: name,
            // Removing the scanned folder must not take a store game with it.
            libraryFolderId: null,
            isInstalled: true,
          })
          .where(eq(games.id, gameId))
          .run();
        transaction
          .update(gameLaunch)
          .set({gameFolderPath, executablePath: null})
          .where(eq(gameLaunch.gameId, gameId))
          .run();
        // The store's name may find the game where the name of its folder did not.
        transaction
          .delete(providerData)
          .where(and(eq(providerData.gameId, gameId), isNull(providerData.providerGameId)))
          .run();
      }
      transaction
        .update(games)
        .set({isInstalled: false})
        .where(inArray(games.id, [...uninstalledGameIds]))
        .run();
    });
  }

  changeExecutable(gameId: number, executablePath: string): boolean {
    const {changes} = this.database
      .update(gameLaunch)
      .set({executablePath})
      .where(and(eq(gameLaunch.gameId, gameId), isNotNull(gameLaunch.executablePath)))
      .run();
    return changes > 0;
  }

  changeLaunchArguments(gameId: number, launchArguments: string): boolean {
    const {changes} = this.database
      .update(gameLaunch)
      .set({launchArguments})
      .where(and(eq(gameLaunch.gameId, gameId), isNotNull(gameLaunch.executablePath)))
      .run();
    return changes > 0;
  }

  setFavorite(gameId: number, isFavorite: boolean): boolean {
    const {changes} = this.database
      .update(games)
      .set({isFavorite})
      .where(eq(games.id, gameId))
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
      storeGameId:
        newGame.standaloneName === undefined ? newGame.gameFolderPath : newGame.executablePath,
      storeName: newGame.standaloneName ?? null,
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

function insertStoreGame(
  transaction: EstanteTransaction,
  store: OnlineStore,
  {storeGameId, name, gameFolderPath}: InstalledStoreGame,
  addedAt: Date,
): void {
  const {id} = transaction
    .insert(games)
    .values({store, storeGameId, storeName: name, addedAt})
    .returning({id: games.id})
    .get();
  transaction.insert(gameLaunch).values({gameId: id, gameFolderPath}).run();
}
