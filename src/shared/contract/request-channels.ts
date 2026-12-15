import {z} from 'zod';
import {channelNames} from './channel-names';
import type {RequestChannel} from './request-channel';

export const requestChannels = {
  getApplicationInformation: {
    name: channelNames.getApplicationInformation,
    request: z.undefined(),
    response: z.object({version: z.string()}),
  },
} satisfies Record<keyof typeof channelNames, RequestChannel>;
