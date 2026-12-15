import {requestChannelNames} from '../../shared/contract/channel-names';

export const queryKeys = {
  applicationInformation: [requestChannelNames.getApplicationInformation],
  libraryFolders: [requestChannelNames.listLibraryFolders],
  games: [requestChannelNames.listGames],
} as const;
