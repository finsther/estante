import axios, {AxiosError, type AxiosAdapter} from 'axios';
import {describe, expect, it, vi} from 'vitest';
import {RAWG_API_URL} from './rawg-game-metadata-provider';
import {RawgMetadataProviderAccess} from './rawg-metadata-provider-access';

// RAWG answers 401 with {"error": "The API key is not found"} to a key it does not know.
const rawgAnswer = vi.hoisted(() => ({
  respond: (apiKey: unknown): 'accepted' | 'unauthorized' | 'unreachable' =>
    apiKey === 'valid-key' ? 'accepted' : 'unauthorized',
}));

vi.mock('./create-rawg-client', () => ({
  createRawgClient: (apiKey: string) => {
    const adapter: AxiosAdapter = config => {
      const answer = rawgAnswer.respond(apiKey);
      if (answer === 'unreachable') {
        return Promise.reject(new AxiosError('getaddrinfo ENOTFOUND', 'ENOTFOUND', config));
      }
      const response = {
        data: answer === 'accepted' ? {results: []} : {error: 'The API key is not found'},
        status: answer === 'accepted' ? 200 : 401,
        statusText: '',
        headers: {},
        config,
      };
      return answer === 'accepted'
        ? Promise.resolve(response)
        : Promise.reject(
            new AxiosError(
              'Request failed with status code 401',
              'ERR_BAD_REQUEST',
              config,
              {},
              response,
            ),
          );
    };
    return axios.create({baseURL: RAWG_API_URL, params: {key: apiKey}, adapter});
  },
}));

describe('RawgMetadataProviderAccess', () => {
  it('prefers the user key over the one built into Estante', () => {
    expect(new RawgMetadataProviderAccess('bundled-key', 'user-key').apiKeySource()).toBe('user');
    expect(new RawgMetadataProviderAccess('bundled-key', undefined).apiKeySource()).toBe('bundled');
  });

  it('has no provider when there is no key at all', () => {
    const access = new RawgMetadataProviderAccess('', undefined);

    expect(access.apiKeySource()).toBe('none');
    expect(access.current()).toBeUndefined();
  });

  it('switches keys without restarting', () => {
    const access = new RawgMetadataProviderAccess(undefined, undefined);

    access.useApiKey('user-key');
    expect(access.apiKeySource()).toBe('user');
    expect(access.current()?.id).toBe('rawg');

    access.useApiKey(undefined);
    expect(access.current()).toBeUndefined();
  });

  it('tells a key RAWG accepts from one it turns down', async () => {
    const access = new RawgMetadataProviderAccess(undefined, undefined);

    await expect(access.acceptsApiKey('valid-key')).resolves.toBe(true);
    await expect(access.acceptsApiKey('mistyped-key')).resolves.toBe(false);
  });

  it('rejects when RAWG cannot be reached', async () => {
    rawgAnswer.respond = () => 'unreachable';
    const access = new RawgMetadataProviderAccess(undefined, undefined);

    await expect(access.acceptsApiKey('valid-key')).rejects.toThrow('ENOTFOUND');
  });
});
