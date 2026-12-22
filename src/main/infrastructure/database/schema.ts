import {index, integer, primaryKey, sqliteTable, text, uniqueIndex} from 'drizzle-orm/sqlite-core';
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
    addedAt: integer('added_at', {mode: 'timestamp_ms'}).notNull(),
    isHidden: integer('is_hidden', {mode: 'boolean'}).notNull().default(false),
  },
  table => [uniqueIndex('games_store_game_unique').on(table.store, table.storeGameId)],
);

export const gameLaunch = sqliteTable('game_launch', {
  gameId: integer('game_id')
    .primaryKey()
    .references(() => games.id, {onDelete: 'cascade'}),
  executablePath: text('executable_path').notNull(),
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
    kind: text('kind', {enum: ['banner', 'cover', 'chosenBanner']}).notNull(),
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

// One row per setting, its value stored as JSON so each setting keeps its own type.
export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value', {mode: 'json'}).notNull(),
});
