import {HttpStatusCode, isAxiosError, type AxiosInstance} from 'axios';
import {z} from 'zod';
import type {CoverProviderCredentials} from '../../../shared/model/cover-provider';

export const IGDB_API_URL = 'https://api.igdb.com/v4';
export const TWITCH_TOKEN_URL = 'https://id.twitch.tv/oauth2/token';

// IGDB answers 429 above 4 requests per second.
const MINIMUM_REQUEST_INTERVAL_IN_MILLISECONDS = 250;

const accessTokenResponseSchema = z.object({access_token: z.string().min(1)});

function isUnauthorized(error: unknown): boolean {
  return isAxiosError(error) && error.response?.status === HttpStatusCode.Unauthorized;
}

function wait(milliseconds: number): Promise<void> {
  return new Promise(resolve => {
    setTimeout(resolve, milliseconds);
  });
}

export class IgdbClient {
  private accessToken: string | undefined;
  private nextRequestTime = 0;

  constructor(
    private readonly httpClient: AxiosInstance,
    private readonly credentials: CoverProviderCredentials,
  ) {}

  async query(endpoint: string, query: string): Promise<unknown> {
    if (this.accessToken === undefined) {
      return this.send(endpoint, query, await this.requestAccessToken());
    }
    try {
      return await this.send(endpoint, query, this.accessToken);
    } catch (error) {
      // A token lasts about two months and Twitch may revoke it sooner.
      if (isUnauthorized(error)) {
        return this.send(endpoint, query, await this.requestAccessToken());
      }
      throw error;
    }
  }

  private async requestAccessToken(): Promise<string> {
    // Sent as a form, because an address with the secret in it could end up in a log.
    const response = await this.httpClient.post(
      TWITCH_TOKEN_URL,
      new URLSearchParams({
        client_id: this.credentials.clientId,
        client_secret: this.credentials.clientSecret,
        grant_type: 'client_credentials',
      }),
    );
    this.accessToken = accessTokenResponseSchema.parse(response.data).access_token;
    return this.accessToken;
  }

  private async send(endpoint: string, query: string, accessToken: string): Promise<unknown> {
    await this.waitForTurn();
    const response = await this.httpClient.post<unknown>(`${IGDB_API_URL}/${endpoint}`, query, {
      headers: {
        'Client-ID': this.credentials.clientId,
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'text/plain',
      },
    });
    return response.data;
  }

  private async waitForTurn(): Promise<void> {
    const now = Date.now();
    const requestTime = Math.max(now, this.nextRequestTime);
    this.nextRequestTime = requestTime + MINIMUM_REQUEST_INTERVAL_IN_MILLISECONDS;
    if (requestTime > now) {
      await wait(requestTime - now);
    }
  }
}
