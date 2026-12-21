import type {MetadataProviderId, ProviderGameCandidate} from '../../shared/model/game';
import {failure, success, type Result} from '../../shared/result';
import type {MetadataProviderAccess} from '../ports/metadata-provider-access';

export interface SearchProviderGamesDependencies {
  readonly metadataProviders: Pick<MetadataProviderAccess, 'current'>;
}

export async function searchProviderGames(
  {metadataProviders}: SearchProviderGamesDependencies,
  provider: MetadataProviderId,
  query: string,
): Promise<Result<ProviderGameCandidate[], 'providerUnavailable'>> {
  const metadataProvider = metadataProviders.current();
  if (metadataProvider?.id !== provider) {
    return failure('providerUnavailable');
  }
  return success(await metadataProvider.searchGames(query));
}
