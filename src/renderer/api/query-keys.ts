import {requestChannelNames} from '../../shared/contract/channel-names';
import type {MetadataProviderId} from '../../shared/model/game';

export const queryKeys = {
  applicationInformation: [requestChannelNames.getApplicationInformation],
  libraryFolders: [requestChannelNames.listLibraryFolders],
  games: [requestChannelNames.listGames],
  providerGames: (provider: MetadataProviderId, query: string) =>
    [requestChannelNames.searchProviderGames, provider, query] as const,
} as const;
