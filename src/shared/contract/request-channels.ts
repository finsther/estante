import {z} from 'zod';
import {achievementListSchema} from '../model/achievement';
import {applicationUpdateSchema} from '../model/application-update';
import {coverProviderCredentialsSchema} from '../model/cover-provider';
import {
  chosenImageKindSchema,
  gameSummarySchema,
  launchArgumentsSchema,
  metadataProviderIdSchema,
  onlineStoreSchema,
  providerGameCandidateSchema,
  runningGameIdsSchema,
} from '../model/game';
import {collectionNameSchema, gameCollectionSchema} from '../model/game-collection';
import {writtenGameInformationSchema} from '../model/game-information';
import {libraryBackupSchema} from '../model/library-backup';
import {libraryFolderSchema} from '../model/library-folder';
import {playHistorySchema} from '../model/play-history';
import {systemSettingsChangeSchema, systemSettingsSchema} from '../model/system-settings';
import {requestChannelNames} from './channel-names';
import type {RequestChannel} from './request-channel';

function resultSchema<
  ValueSchema extends z.ZodType,
  const ErrorCodes extends readonly [string, ...string[]],
>(value: ValueSchema, errorCodes: ErrorCodes) {
  return z.discriminatedUnion('ok', [
    z.object({ok: z.literal(true), value}),
    z.object({ok: z.literal(false), error: z.object({code: z.enum(errorCodes)})}),
  ]);
}

const gameRequestSchema = z.object({gameId: z.number().int().positive()});

const collectionRequestSchema = z.object({collectionId: z.number().int().positive()});

const gameImageRequestSchema = gameRequestSchema.extend({kind: chosenImageKindSchema});

const providerRequestSchema = z.object({provider: metadataProviderIdSchema});

// One key of the on-screen keyboard: a single character, however many units it takes.
const INSERTED_TEXT_MAXIMUM_LENGTH = 8;

export const requestChannels = {
  getApplicationInformation: {
    name: requestChannelNames.getApplicationInformation,
    request: z.undefined(),
    response: z.object({version: z.string()}),
  },
  addLibraryFolder: {
    name: requestChannelNames.addLibraryFolder,
    request: z.undefined(),
    response: resultSchema(libraryFolderSchema, ['selectionCancelled', 'folderAlreadyAdded']),
  },
  listLibraryFolders: {
    name: requestChannelNames.listLibraryFolders,
    request: z.undefined(),
    response: z.array(libraryFolderSchema),
  },
  scanLibraryFolder: {
    name: requestChannelNames.scanLibraryFolder,
    request: z.object({libraryFolderId: z.number().int().positive()}),
    response: resultSchema(z.object({addedGameCount: z.number().int().nonnegative()}), [
      'unknownLibraryFolder',
    ]),
  },
  removeLibraryFolder: {
    name: requestChannelNames.removeLibraryFolder,
    request: z.object({libraryFolderId: z.number().int().positive()}),
    response: resultSchema(z.undefined(), ['unknownLibraryFolder']),
  },
  syncStoreLibrary: {
    name: requestChannelNames.syncStoreLibrary,
    request: z.object({store: onlineStoreSchema}),
    response: resultSchema(z.object({addedGameCount: z.number().int().nonnegative()}), [
      'storeNotFound',
    ]),
  },
  listGames: {
    name: requestChannelNames.listGames,
    request: z.undefined(),
    response: z.array(gameSummarySchema),
  },
  getPlayHistory: {
    name: requestChannelNames.getPlayHistory,
    request: z.undefined(),
    response: playHistorySchema,
  },
  launchGame: {
    name: requestChannelNames.launchGame,
    request: gameRequestSchema,
    response: resultSchema(z.undefined(), ['unknownGame', 'alreadyRunning', 'launchFailed']),
  },
  addGameExecutable: {
    name: requestChannelNames.addGameExecutable,
    request: z.undefined(),
    response: resultSchema(z.object({gameId: z.number().int().positive()}), [
      'selectionCancelled',
      'gameAlreadyInLibrary',
    ]),
  },
  changeGameExecutable: {
    name: requestChannelNames.changeGameExecutable,
    request: gameRequestSchema,
    response: resultSchema(z.undefined(), ['selectionCancelled', 'unknownGame']),
  },
  editGameInformation: {
    name: requestChannelNames.editGameInformation,
    request: gameRequestSchema.extend({
      information: writtenGameInformationSchema,
      // Only for a game that Estante opens by its executable.
      launchArguments: launchArgumentsSchema.optional(),
    }),
    response: resultSchema(z.undefined(), ['unknownGame']),
  },
  chooseGameImage: {
    name: requestChannelNames.chooseGameImage,
    request: gameImageRequestSchema,
    response: resultSchema(z.undefined(), ['selectionCancelled', 'unknownGame', 'unreadableImage']),
  },
  removeChosenGameImage: {
    name: requestChannelNames.removeChosenGameImage,
    request: gameImageRequestSchema,
    response: resultSchema(z.undefined(), ['unknownGame']),
  },
  showGameInFolder: {
    name: requestChannelNames.showGameInFolder,
    request: gameRequestSchema,
    response: resultSchema(z.undefined(), ['unknownGame']),
  },
  removeGame: {
    name: requestChannelNames.removeGame,
    request: gameRequestSchema,
    response: resultSchema(z.undefined(), ['unknownGame']),
  },
  restoreGame: {
    name: requestChannelNames.restoreGame,
    request: gameRequestSchema,
    response: resultSchema(z.undefined(), ['unknownGame']),
  },
  setFavoriteGame: {
    name: requestChannelNames.setFavoriteGame,
    request: gameRequestSchema.extend({isFavorite: z.boolean()}),
    response: resultSchema(z.undefined(), ['unknownGame']),
  },
  listGameCollections: {
    name: requestChannelNames.listGameCollections,
    request: z.undefined(),
    response: z.array(gameCollectionSchema),
  },
  createGameCollection: {
    name: requestChannelNames.createGameCollection,
    request: gameRequestSchema.extend({name: collectionNameSchema}),
    response: resultSchema(z.undefined(), ['nameAlreadyUsed', 'unknownGame']),
  },
  renameGameCollection: {
    name: requestChannelNames.renameGameCollection,
    request: collectionRequestSchema.extend({name: collectionNameSchema}),
    response: resultSchema(z.undefined(), ['nameAlreadyUsed', 'unknownCollection']),
  },
  removeGameCollection: {
    name: requestChannelNames.removeGameCollection,
    request: collectionRequestSchema,
    response: resultSchema(z.undefined(), ['unknownCollection']),
  },
  setGameInCollection: {
    name: requestChannelNames.setGameInCollection,
    request: collectionRequestSchema.extend({
      gameId: z.number().int().positive(),
      isInCollection: z.boolean(),
    }),
    response: resultSchema(z.undefined(), ['unknownCollectionOrGame']),
  },
  openGameSourcePage: {
    name: requestChannelNames.openGameSourcePage,
    request: gameRequestSchema.extend({provider: metadataProviderIdSchema}),
    response: resultSchema(z.undefined(), ['unknownSourcePage']),
  },
  searchProviderGames: {
    name: requestChannelNames.searchProviderGames,
    request: z.object({
      provider: metadataProviderIdSchema,
      query: z.string().trim().min(1).max(200),
    }),
    response: resultSchema(z.array(providerGameCandidateSchema), [
      'providerUnavailable',
      'providerUnreachable',
    ]),
  },
  chooseProviderGame: {
    name: requestChannelNames.chooseProviderGame,
    request: gameRequestSchema.extend({
      provider: metadataProviderIdSchema,
      providerGameId: z.string().min(1).max(64),
    }),
    response: resultSchema(z.undefined(), [
      'unknownGame',
      'providerUnavailable',
      'providerUnreachable',
    ]),
  },
  listAchievements: {
    name: requestChannelNames.listAchievements,
    request: gameRequestSchema,
    response: achievementListSchema,
  },
  revealAchievement: {
    name: requestChannelNames.revealAchievement,
    request: gameRequestSchema.extend({
      achievementId: z.string().min(1).max(256),
      isRevealed: z.boolean(),
    }),
    response: resultSchema(z.undefined(), ['unknownAchievement']),
  },
  markAchievement: {
    name: requestChannelNames.markAchievement,
    request: gameRequestSchema.extend({
      achievementId: z.string().min(1).max(256),
      isMarked: z.boolean(),
    }),
    response: resultSchema(z.undefined(), ['unknownAchievement']),
  },
  getMetadataProviderSettings: {
    name: requestChannelNames.getMetadataProviderSettings,
    request: providerRequestSchema,
    response: z.object({hasApiKey: z.boolean()}),
  },
  saveMetadataProviderApiKey: {
    name: requestChannelNames.saveMetadataProviderApiKey,
    request: providerRequestSchema.extend({apiKey: z.string().trim().min(1).max(200)}),
    response: resultSchema(z.undefined(), [
      'secureStorageUnavailable',
      'invalidApiKey',
      'providerUnreachable',
    ]),
  },
  removeMetadataProviderApiKey: {
    name: requestChannelNames.removeMetadataProviderApiKey,
    request: providerRequestSchema,
    response: z.undefined(),
  },
  openMetadataProviderApiKeyPage: {
    name: requestChannelNames.openMetadataProviderApiKeyPage,
    request: providerRequestSchema,
    response: z.undefined(),
  },
  getCoverProviderSettings: {
    name: requestChannelNames.getCoverProviderSettings,
    request: z.undefined(),
    response: z.object({hasCredentials: z.boolean()}),
  },
  saveCoverProviderCredentials: {
    name: requestChannelNames.saveCoverProviderCredentials,
    request: coverProviderCredentialsSchema,
    response: resultSchema(z.undefined(), [
      'secureStorageUnavailable',
      'invalidCredentials',
      'providerUnreachable',
    ]),
  },
  removeCoverProviderCredentials: {
    name: requestChannelNames.removeCoverProviderCredentials,
    request: z.undefined(),
    response: z.undefined(),
  },
  openCoverProviderCredentialsPage: {
    name: requestChannelNames.openCoverProviderCredentialsPage,
    request: z.undefined(),
    response: z.undefined(),
  },
  listRunningGames: {
    name: requestChannelNames.listRunningGames,
    request: z.undefined(),
    response: runningGameIdsSchema,
  },
  getSystemSettings: {
    name: requestChannelNames.getSystemSettings,
    request: z.undefined(),
    response: systemSettingsSchema,
  },
  changeSystemSettings: {
    name: requestChannelNames.changeSystemSettings,
    request: systemSettingsChangeSchema,
    response: systemSettingsSchema,
  },
  saveLibraryBackup: {
    name: requestChannelNames.saveLibraryBackup,
    request: z.undefined(),
    response: resultSchema(z.undefined(), ['selectionCancelled', 'backupNotSaved']),
  },
  chooseLibraryBackup: {
    name: requestChannelNames.chooseLibraryBackup,
    request: z.undefined(),
    response: resultSchema(libraryBackupSchema, [
      'selectionCancelled',
      'invalidBackup',
      'newerBackup',
    ]),
  },
  restoreLibraryBackup: {
    name: requestChannelNames.restoreLibraryBackup,
    request: z.undefined(),
    response: resultSchema(z.undefined(), [
      'invalidBackup',
      'newerBackup',
      'gameRunning',
      'backupNotRestored',
    ]),
  },
  getApplicationUpdate: {
    name: requestChannelNames.getApplicationUpdate,
    request: z.undefined(),
    response: applicationUpdateSchema,
  },
  checkForApplicationUpdate: {
    name: requestChannelNames.checkForApplicationUpdate,
    request: z.undefined(),
    response: z.undefined(),
  },
  installApplicationUpdate: {
    name: requestChannelNames.installApplicationUpdate,
    request: z.undefined(),
    response: resultSchema(z.undefined(), ['gameRunning']),
  },
  insertText: {
    name: requestChannelNames.insertText,
    request: z.object({text: z.string().min(1).max(INSERTED_TEXT_MAXIMUM_LENGTH)}),
    response: z.undefined(),
  },
  pressEditingKey: {
    name: requestChannelNames.pressEditingKey,
    request: z.object({key: z.enum(['ArrowLeft', 'ArrowRight', 'Backspace'])}),
    response: z.undefined(),
  },
} satisfies Record<keyof typeof requestChannelNames, RequestChannel>;
