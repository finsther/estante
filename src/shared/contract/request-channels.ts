import {z} from 'zod';
import {gameSummarySchema, metadataProviderIdSchema} from '../model/game';
import {libraryFolderSchema} from '../model/library-folder';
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
  listGames: {
    name: requestChannelNames.listGames,
    request: z.undefined(),
    response: z.array(gameSummarySchema),
  },
  launchGame: {
    name: requestChannelNames.launchGame,
    request: gameRequestSchema,
    response: resultSchema(z.undefined(), ['unknownGame', 'launchFailed']),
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
  openGameSourcePage: {
    name: requestChannelNames.openGameSourcePage,
    request: gameRequestSchema.extend({provider: metadataProviderIdSchema}),
    response: resultSchema(z.undefined(), ['unknownSourcePage']),
  },
} satisfies Record<keyof typeof requestChannelNames, RequestChannel>;
