import {requestChannelNames} from '../../shared/contract/channel-names';
import type {MetadataProviderId} from '../../shared/model/game';

export const queryKeys = {
  applicationInformation: [requestChannelNames.getApplicationInformation],
  applicationUpdate: [requestChannelNames.getApplicationUpdate],
  libraryFolders: [requestChannelNames.listLibraryFolders],
  games: [requestChannelNames.listGames],
  playHistory: [requestChannelNames.getPlayHistory],
  gameCollections: [requestChannelNames.listGameCollections],
  achievements: [requestChannelNames.listAchievements],
  gameAchievements: (gameId: number) => [requestChannelNames.listAchievements, gameId] as const,
  runningGames: [requestChannelNames.listRunningGames],
  systemSettings: [requestChannelNames.getSystemSettings],
  providerGames: (provider: MetadataProviderId, query: string) =>
    [requestChannelNames.searchProviderGames, provider, query] as const,
  metadataProviderSettings: (provider: MetadataProviderId) =>
    [requestChannelNames.getMetadataProviderSettings, provider] as const,
  coverProviderSettings: [requestChannelNames.getCoverProviderSettings],
  imageSeedColor: (imageUrl: string | null) => ['imageSeedColor', imageUrl] as const,
} as const;
