import {HttpStatusCode, isAxiosError} from 'axios';
import type {GameMetadataProvider} from '../../ports/game-metadata-provider';
import type {MetadataProviderAccess} from '../../ports/metadata-provider-access';
import {createRawgClient} from './create-rawg-client';
import {RawgGameMetadataProvider} from './rawg-game-metadata-provider';

export class RawgMetadataProviderAccess implements MetadataProviderAccess {
  private metadataProvider: GameMetadataProvider | undefined;

  constructor(apiKey: string | undefined) {
    this.useApiKey(apiKey);
  }

  current(): GameMetadataProvider | undefined {
    return this.metadataProvider;
  }

  // RAWG answers 401 to a key it does not know.
  async acceptsApiKey(apiKey: string): Promise<boolean> {
    try {
      await createRawgClient(apiKey).get('/games', {params: {page_size: 1}});
      return true;
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === HttpStatusCode.Unauthorized) {
        return false;
      }
      throw error;
    }
  }

  useApiKey(apiKey: string | undefined): void {
    this.metadataProvider =
      apiKey === undefined ? undefined : new RawgGameMetadataProvider(createRawgClient(apiKey));
  }
}
