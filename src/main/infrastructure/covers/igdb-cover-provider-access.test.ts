import axios, {AxiosError, type AxiosAdapter} from 'axios';
import {describe, expect, it} from 'vitest';
import {IgdbCoverProviderAccess} from './igdb-cover-provider-access';
import {TWITCH_TOKEN_URL} from './igdb-client';

const credentials = {clientId: 'client-id', clientSecret: 'client-secret'};

function accessAnswering(tokenStatus: number): IgdbCoverProviderAccess {
  const adapter: AxiosAdapter = config => {
    const status = config.url === TWITCH_TOKEN_URL ? tokenStatus : 200;
    const response = {
      data: config.url === TWITCH_TOKEN_URL ? {access_token: 'token'} : [],
      status,
      statusText: '',
      headers: {},
      config,
    };
    return status === 200
      ? Promise.resolve(response)
      : Promise.reject(
          new AxiosError(
            `Request failed with status code ${String(status)}`,
            '',
            config,
            {},
            response,
          ),
        );
  };
  return new IgdbCoverProviderAccess(undefined, axios.create({adapter}));
}

describe('IgdbCoverProviderAccess', () => {
  it('has a provider only while there are credentials', () => {
    const access = new IgdbCoverProviderAccess(undefined);
    expect(access.current()).toBeUndefined();

    access.useCredentials(credentials);
    expect(access.current()).toBeDefined();

    access.useCredentials(undefined);
    expect(access.current()).toBeUndefined();
  });

  it('accepts the credentials that reach IGDB', async () => {
    await expect(accessAnswering(200).acceptsCredentials(credentials)).resolves.toBe(true);
  });

  it.each([400, 401, 403])('turns down the credentials answered with %i', async status => {
    await expect(accessAnswering(status).acceptsCredentials(credentials)).resolves.toBe(false);
  });

  it('rejects when Twitch is not working', async () => {
    await expect(accessAnswering(503).acceptsCredentials(credentials)).rejects.toThrow('503');
  });
});
