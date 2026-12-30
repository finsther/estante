import {
  index,
  integer,
  primaryKey,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core';
import type {GameInformationEdits} from '../../../shared/model/game-information';
import {gameStores, metadataProviders, type GameMetadata} from '../../../shared/model/game';

export const libraryFolders = sqliteTable('library_folders', {
  id: integer('id').primaryKey({autoIncrement: true}),
  path: text('path').notNull().unique(),
  addedAt: integer('added_at', {mode: 'timestamp_ms'}).notNull(),
  lastScannedAt: integer('last_scanned_at', {mode: 'timestamp_ms'}),
  isFound: integer('is_found', {mode: 'boolean'}).notNull().default(true),
});

export const games = sqliteTable(
  'games',
  {
    id: integer('id').primaryKey({autoIncrement: true}),
    store: text('store', {enum: gameStores}).notNull(),
    storeGameId: text('store_game_id').notNull(),
    libraryFolderId: integer('library_folder_id').references(() => libraryFolders.id, {
      onDelete: 'set null',
    }),
    // The name the store gives the game; a local game is named after its folder and has none, unless it shares the folder.
    storeName: text('store_name'),
    addedAt: integer('added_at', {mode: 'timestamp_ms'}).notNull(),
    // A game uninstalled from its store, or whose folder was removed, leaves the library but keeps its playtime for when it comes back.
    isInstalled: integer('is_installed', {mode: 'boolean'}).notNull().default(true),
    isHidden: integer('is_hidden', {mode: 'boolean'}).notNull().default(false),
    isFavorite: integer('is_favorite', {mode: 'boolean'}).notNull().default(false),
  },
  table => [uniqueIndex('games_store_game_unique').on(table.store, table.storeGameId)],
);

// Lists of games the user names, such as the ones still to play.
export const collections = sqliteTable('collections', {
  id: integer('id').primaryKey({autoIncrement: true}),
  name: text('name').notNull(),
  createdAt: integer('created_at', {mode: 'timestamp_ms'}).notNull(),
});

export const collectionGames = sqliteTable(
  'collection_games',
  {
    collectionId: integer('collection_id')
      .notNull()
      .references(() => collections.id, {onDelete: 'cascade'}),
    gameId: integer('game_id')
      .notNull()
      .references(() => games.id, {onDelete: 'cascade'}),
  },
  table => [primaryKey({columns: [table.collectionId, table.gameId]})],
);

export const gameLaunch = sqliteTable('game_launch', {
  gameId: integer('game_id')
    .primaryKey()
    .references(() => games.id, {onDelete: 'cascade'}),
  // Null when the store opens the game.
  executablePath: text('executable_path'),
  gameFolderPath: text('game_folder_path').notNull(),
  launchArguments: text('launch_arguments').notNull().default(''),
  watchedExecutablePath: text('watched_executable_path'),
});

// A row with no provider game id records a search that found nothing, so it is not repeated on every start.
export const providerData = sqliteTable(
  'provider_data',
  {
    gameId: integer('game_id')
      .notNull()
      .references(() => games.id, {onDelete: 'cascade'}),
    provider: text('provider', {enum: metadataProviders}).notNull(),
    providerGameId: text('provider_game_id'),
    sourceUrl: text('source_url'),
    metadata: text('metadata', {mode: 'json'}).$type<GameMetadata>(),
    rawData: text('raw_data', {mode: 'json'}).$type<unknown>(),
    bannerImageUrl: text('banner_image_url'),
    fetchedAt: integer('fetched_at', {mode: 'timestamp_ms'}).notNull(),
  },
  table => [primaryKey({columns: [table.gameId, table.provider]})],
);

// What each game was searched for as, so another name or year is searched again. A row with no image records a search that found nothing.
export const coverSearches = sqliteTable('cover_searches', {
  gameId: integer('game_id')
    .primaryKey()
    .references(() => games.id, {onDelete: 'cascade'}),
  searchedName: text('searched_name').notNull(),
  searchedReleaseYear: integer('searched_release_year'),
  searchedAt: integer('searched_at', {mode: 'timestamp_ms'}).notNull(),
  providerGameId: text('provider_game_id'),
  imageUrl: text('image_url'),
});

// Kept apart from the provider's data, so a new download never replaces what the user wrote.
export const gameEdits = sqliteTable('game_edits', {
  gameId: integer('game_id')
    .primaryKey()
    .references(() => games.id, {onDelete: 'cascade'}),
  edits: text('edits', {mode: 'json'}).$type<GameInformationEdits>().notNull(),
});

// Images are kept on disk so the library shows them offline; the source address tells when a newer one is due.
export const gameImages = sqliteTable(
  'game_images',
  {
    gameId: integer('game_id')
      .notNull()
      .references(() => games.id, {onDelete: 'cascade'}),
    kind: text('kind', {enum: ['banner', 'cover', 'chosenBanner', 'providerCover']}).notNull(),
    sourceUrl: text('source_url').notNull(),
    fileName: text('file_name').notNull(),
    savedAt: integer('saved_at', {mode: 'timestamp_ms'}).notNull(),
  },
  table => [primaryKey({columns: [table.gameId, table.kind]})],
);

// Playtime is always added up from sessions; a session's end moves forward while the game runs, so a crash loses at most a minute.
export const playSessions = sqliteTable(
  'play_sessions',
  {
    id: integer('id').primaryKey({autoIncrement: true}),
    gameId: integer('game_id')
      .notNull()
      .references(() => games.id, {onDelete: 'cascade'}),
    startedAt: integer('started_at', {mode: 'timestamp_ms'}).notNull(),
    endedAt: integer('ended_at', {mode: 'timestamp_ms'}).notNull(),
  },
  table => [index('play_sessions_game_index').on(table.gameId)],
);

// Which Steam game each game's achievements come from. A row with no app records a search that found nothing.
export const achievementLists = sqliteTable('achievement_lists', {
  gameId: integer('game_id')
    .primaryKey()
    .references(() => games.id, {onDelete: 'cascade'}),
  steamAppId: text('steam_app_id'),
  searchedName: text('searched_name').notNull(),
  searchedAt: integer('searched_at', {mode: 'timestamp_ms'}).notNull(),
  // Apart from the search, because the lists in Steam's files do not tell how rare anything is.
  rarityCheckedAt: integer('rarity_checked_at', {mode: 'timestamp_ms'}),
});

// The user's mark and Steam's unlock are kept apart, so one is never taken for the other.
export const achievements = sqliteTable(
  'achievements',
  {
    gameId: integer('game_id')
      .notNull()
      .references(() => games.id, {onDelete: 'cascade'}),
    achievementId: text('achievement_id').notNull(),
    position: integer('position').notNull(),
    name: text('name').notNull(),
    description: text('description'),
    isHidden: integer('is_hidden', {mode: 'boolean'}).notNull(),
    markedAt: integer('marked_at', {mode: 'timestamp_ms'}),
    isUnlockedInSteam: integer('is_unlocked_in_steam', {mode: 'boolean'}).notNull().default(false),
    // Null when Steam does not tell the date.
    steamUnlockedAt: integer('steam_unlocked_at', {mode: 'timestamp_ms'}),
    isRevealed: integer('is_revealed', {mode: 'boolean'}).notNull().default(false),
    // Null until Steam tells which percentage of the players has it.
    playerPercentage: real('player_percentage'),
  },
  table => [primaryKey({columns: [table.gameId, table.achievementId]})],
);

// One row per setting, its value stored as JSON so each setting keeps its own type.
export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value', {mode: 'json'}).notNull(),
});
