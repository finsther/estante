import axios, {type AxiosAdapter, type InternalAxiosRequestConfig} from 'axios';
import {describe, expect, it, vi} from 'vitest';
import {RAWG_API_URL, RawgGameMetadataProvider} from './rawg-game-metadata-provider';

const hollowKnight = {
  id: 9767,
  slug: 'hollow-knight',
  name: 'Hollow Knight',
  released: '2017-02-23',
  description_raw: 'Forge your own path in Hollow Knight!\n',
  rating: 4.41,
  genres: [
    {id: 4, name: 'Action'},
    {id: 51, name: 'Indie'},
  ],
  developers: [{id: 8411, name: 'Team Cherry'}],
};

function providerAnswering(responses: Record<string, unknown>) {
  const adapter = vi.fn<AxiosAdapter>((config: InternalAxiosRequestConfig) => {
    const data = responses[config.url ?? ''];
    if (data === undefined) {
      return Promise.reject(new Error(`Unexpected request to ${String(config.url)}`));
    }
    return Promise.resolve({data, status: 200, statusText: 'OK', headers: {}, config});
  });
  const client = axios.create({baseURL: RAWG_API_URL, params: {key: 'test-key'}, adapter});
  return {provider: new RawgGameMetadataProvider(client), adapter};
}

describe('RawgGameMetadataProvider', () => {
  it('reads the details of the search result with the same name', async () => {
    const {provider, adapter} = providerAnswering({
      '/games': {
        results: [
          {id: 1, name: 'Hollow Knight: Silksong'},
          {id: 9767, name: 'Hollow Knight'},
        ],
      },
      '/games/9767': hollowKnight,
    });

    await expect(provider.findGame('hollow knight')).resolves.toEqual({
      providerGameId: '9767',
      sourceUrl: 'https://rawg.io/games/hollow-knight',
      metadata: {
        provider: 'rawg',
        name: 'Hollow Knight',
        genres: ['Action', 'Indie'],
        developers: ['Team Cherry'],
        releaseYear: 2017,
        description: 'Forge your own path in Hollow Knight!',
        rating: 4.41,
      },
      rawData: hollowKnight,
    });
    expect(adapter.mock.calls[0]?.[0].params).toMatchObject({
      key: 'test-key',
      search: 'hollow knight',
      search_precise: true,
    });
  });

  it('finds nothing when no result has the same name', async () => {
    const {provider, adapter} = providerAnswering({
      '/games': {results: [{id: 1, name: 'Neverness to Everness'}]},
    });

    await expect(provider.findGame('NTEGlobal')).resolves.toBeUndefined();
    expect(adapter).toHaveBeenCalledOnce();
  });

  it('leaves out what RAWG does not know about a game', async () => {
    const {provider} = providerAnswering({
      '/games': {results: [{id: 2, name: 'Celeste'}]},
      '/games/2': {id: 2, slug: 'celeste', name: 'Celeste', released: null, rating: 0},
    });

    await expect(provider.findGame('Celeste')).resolves.toMatchObject({
      metadata: {genres: [], developers: [], releaseYear: null, description: null, rating: null},
    });
  });

  it('rejects when RAWG cannot be reached', async () => {
    const {provider} = providerAnswering({});

    await expect(provider.findGame('Celeste')).rejects.toThrow();
  });
});
