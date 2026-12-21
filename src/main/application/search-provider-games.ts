import type {MetadataProviderId, ProviderGameCandidate} from '../../shared/model/game';
import {failure, success, type Result} from '../../shared/result';
import type {GameMetadataProvider} from '../ports/game-metadata-provider';

export interface SearchProviderGamesDependencies {
  // Undefined when Estante was built without a key for the provider.
  readonly metadataProvider: GameMetadataProvider | undefined;
}

export async function searchProviderGames(
  {metadataProvider}: SearchProviderGamesDependencies,
  provider: MetadataProviderId,
  query: string,
): Promise<Result<ProviderGameCandidate[], 'providerUnavailable'>> {
  if (metadataProvider?.id !== provider) {
    return failure('providerUnavailable');
  }
  return success(await metadataProvider.searchGames(query));
}
