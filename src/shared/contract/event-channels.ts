import {z} from 'zod';
import {applicationUpdateSchema} from '../model/application-update';
import {runningGameIdsSchema} from '../model/game';
import {libraryScanProgressSchema} from '../model/library-folder';
import {eventChannelNames} from './channel-names';

export interface EventChannel<PayloadSchema extends z.ZodType = z.ZodType> {
  readonly name: string;
  readonly payload: PayloadSchema;
}

export type PayloadOf<Channel extends EventChannel> = z.output<Channel['payload']>;

export const eventChannels = {
  libraryChanged: {name: eventChannelNames.libraryChanged, payload: z.undefined()},
  scanProgressed: {name: eventChannelNames.scanProgressed, payload: libraryScanProgressSchema},
  runningGamesChanged: {
    name: eventChannelNames.runningGamesChanged,
    payload: runningGameIdsSchema,
  },
  applicationUpdateChanged: {
    name: eventChannelNames.applicationUpdateChanged,
    payload: applicationUpdateSchema,
  },
} satisfies Record<keyof typeof eventChannelNames, EventChannel>;
