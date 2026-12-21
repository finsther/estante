import {HttpStatusCode, isAxiosError} from 'axios';
import type {ApiKeySource} from '../../../shared/model/metadata-provider-settings';
import type {GameMetadataProvider} from '../../ports/game-metadata-provider';
import type {MetadataProviderAccess} from '../../ports/metadata-provider-access';
import {createRawgClient} from './create-rawg-client';
import {RawgGameMetadataProvider} from './rawg-game-metadata-provider';

export class RawgMetadataProviderAccess implements MetadataProviderAccess {
  private metadataProvider: GameMetadataProvider | undefined;
  private keySource: ApiKeySource = 'none';

  // A build made without MAIN_VITE_RAWG_API_KEY has an empty bundled key.
  constructor(
    private readonly bundledApiKey: string | undefined,
    userApiKey: string | undefined,
  ) {
    this.useApiKey(userApiKey);
  }

  current(): GameMetadataProvider | undefined {
    return this.metadataProvider;
  }

  apiKeySource(): ApiKeySource {
    return this.keySource;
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

  useApiKey(userApiKey: string | undefined): void {
    const bundledApiKey = this.bundledApiKey === '' ? undefined : this.bundledApiKey;
    const apiKey = userApiKey ?? bundledApiKey;
    if (userApiKey !== undefined) {
      this.keySource = 'user';
    } else if (bundledApiKey !== undefined) {
      this.keySource = 'bundled';
    } else {
      this.keySource = 'none';
    }
    this.metadataProvider =
      apiKey === undefined ? undefined : new RawgGameMetadataProvider(createRawgClient(apiKey));
  }
}
