import axios, {AxiosError, type AxiosAdapter} from 'axios';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {IGDB_API_URL, IgdbClient, TWITCH_TOKEN_URL} from './igdb-client';

const credentials = {clientId: 'client-id', clientSecret: 'client-secret'};

let acceptedToken: string;
let issuedTokenCount: number;

const adapter = vi.fn<AxiosAdapter>(config => {
  const answer = (status: number, data: unknown) => ({
    data,
    status,
    statusText: '',
    headers: {},
    config,
  });
  if (config.url === TWITCH_TOKEN_URL) {
    issuedTokenCount += 1;
    acceptedToken = `token-${String(issuedTokenCount)}`;
    return Promise.resolve(
      answer(200, {access_token: acceptedToken, expires_in: 5_587_808, token_type: 'bearer'}),
    );
  }
  return config.headers.get('Authorization') === `Bearer ${acceptedToken}`
    ? Promise.resolve(answer(200, [{id: 1}]))
    : Promise.reject(
        new AxiosError(
          'Request failed with status code 401',
          'ERR_BAD_REQUEST',
          config,
          {},
          answer(401, {message: 'Authorization Failure'}),
        ),
      );
});

function createClient(): IgdbClient {
  return new IgdbClient(axios.create({adapter}), credentials);
}

function requestedUrls(): (string | undefined)[] {
  return adapter.mock.calls.map(([config]) => config.url);
}

describe('IgdbClient', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    adapter.mockClear();
    acceptedToken = '';
    issuedTokenCount = 0;
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('asks Twitch for a token without putting the secret in the address', async () => {
    await expect(createClient().query('games', 'fields name;')).resolves.toEqual([{id: 1}]);

    const [tokenRequest, gamesRequest] = adapter.mock.calls.map(([config]) => config);
    expect(tokenRequest?.url).toBe(TWITCH_TOKEN_URL);
    expect(tokenRequest?.params).toBeUndefined();
    expect(String(tokenRequest?.data)).toBe(
      'client_id=client-id&client_secret=client-secret&grant_type=client_credentials',
    );
    expect(gamesRequest?.url).toBe(`${IGDB_API_URL}/games`);
    expect(gamesRequest?.data).toBe('fields name;');
    expect(gamesRequest?.headers.get('Client-ID')).toBe('client-id');
  });

  it('uses the same token until IGDB turns it down, then asks for another', async () => {
    const client = createClient();
    await client.query('games', 'fields name;');
    const secondQuery = client.query('games', 'fields name;');
    await vi.runAllTimersAsync();
    await secondQuery;
    expect(issuedTokenCount).toBe(1);

    acceptedToken = 'another-token';
    const queryWithOldToken = client.query('games', 'fields name;');
    await vi.runAllTimersAsync();

    await expect(queryWithOldToken).resolves.toEqual([{id: 1}]);
    expect(issuedTokenCount).toBe(2);
  });

  it('sends at most four requests per second', async () => {
    const client = createClient();
    await client.query('games', 'fields name;');
    adapter.mockClear();

    const queries = Promise.all(Array.from({length: 8}, () => client.query('games', 'fields id;')));
    await vi.advanceTimersByTimeAsync(1000);
    expect(requestedUrls()).toHaveLength(4);

    await vi.runAllTimersAsync();
    await queries;
    expect(requestedUrls()).toHaveLength(8);
  });
});
