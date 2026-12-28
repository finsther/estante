import axios, {HttpStatusCode, isAxiosError, type AxiosInstance} from 'axios';
import type {CoverProviderCredentials} from '../../../shared/model/cover-provider';
import type {CoverProviderAccess} from '../../ports/cover-provider-access';
import type {GameCoverProvider} from '../../ports/game-cover-provider';
import {IgdbClient} from './igdb-client';
import {IgdbGameCoverProvider} from './igdb-game-cover-provider';

const REQUEST_TIMEOUT_IN_MILLISECONDS = 30_000;

// Twitch answers 400 to a client it does not know and 403 to a wrong secret; IGDB answers 401 to a token it does not accept.
const REJECTED_CREDENTIALS_STATUSES: readonly number[] = [
  HttpStatusCode.BadRequest,
  HttpStatusCode.Unauthorized,
  HttpStatusCode.Forbidden,
];

export class IgdbCoverProviderAccess implements CoverProviderAccess {
  private coverProvider: GameCoverProvider | undefined;

  constructor(
    credentials: CoverProviderCredentials | undefined,
    private readonly httpClient: AxiosInstance = axios.create({
      timeout: REQUEST_TIMEOUT_IN_MILLISECONDS,
    }),
  ) {
    this.useCredentials(credentials);
  }

  current(): GameCoverProvider | undefined {
    return this.coverProvider;
  }

  async acceptsCredentials(credentials: CoverProviderCredentials): Promise<boolean> {
    try {
      await new IgdbClient(this.httpClient, credentials).query('games', 'fields name; limit 1;');
      return true;
    } catch (error) {
      if (
        isAxiosError(error) &&
        error.response !== undefined &&
        REJECTED_CREDENTIALS_STATUSES.includes(error.response.status)
      ) {
        return false;
      }
      throw error;
    }
  }

  useCredentials(credentials: CoverProviderCredentials | undefined): void {
    this.coverProvider =
      credentials === undefined
        ? undefined
        : new IgdbGameCoverProvider(new IgdbClient(this.httpClient, credentials));
  }
}
