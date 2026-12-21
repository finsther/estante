import axios, {type AxiosAdapter, type InternalAxiosRequestConfig} from 'axios';
import {describe, expect, it, vi} from 'vitest';
import {RAWG_API_URL, RawgGameMetadataProvider} from './rawg-game-metadata-provider';

const logInfo = vi.hoisted(() => vi.fn());
vi.mock('electron-log/main', () => ({default: {info: logInfo}}));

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
  background_image: 'https://media.rawg.io/media/games/4cf/4cfc6b7f1850590a4634b08bfab308ab.jpg',
};

type SearchParameters = Record<string, unknown>;

function providerAnswering(
  responses: Record<string, unknown>,
  searchResponse?: (parameters: SearchParameters) => unknown,
) {
  const adapter = vi.fn<AxiosAdapter>((config: InternalAxiosRequestConfig) => {
    const data =
      config.url === '/games' && searchResponse !== undefined
        ? searchResponse(config.params as SearchParameters)
        : responses[config.url ?? ''];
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
      bannerImageUrl: hollowKnight.background_image,
      rawData: hollowKnight,
    });
    expect(adapter.mock.calls[0]?.[0].params).toMatchObject({
      key: 'test-key',
      search: 'hollow knight',
      search_precise: true,
    });
  });

  it('finds nothing when no result has the same name and says what RAWG suggested', async () => {
    const {provider, adapter} = providerAnswering({
      '/games': {results: [{id: 1, name: 'A.V.A Global'}]},
    });

    await expect(provider.findGame('NTE Global')).resolves.toBeUndefined();
    expect(adapter).toHaveBeenCalledOnce();
    expect(logInfo).toHaveBeenCalledWith(
      'RAWG has no game named "NTE Global". It suggested: A.V.A Global',
    );
  });

  it('says so when RAWG returns no results at all', async () => {
    const {provider} = providerAnswering({'/games': {results: []}});

    await expect(provider.findGame('NTEGlobal')).resolves.toBeUndefined();
    expect(logInfo).toHaveBeenCalledWith('RAWG returned no results for "NTEGlobal".');
  });

  it('searches without the edition when the full name only finds other games', async () => {
    const definitiveEdition = {
      id: 432,
      slug: 'grand-theft-auto-iii-the-definitive-edition',
      name: 'Grand Theft Auto III: The Definitive Edition',
    };
    const {provider, adapter} = providerAnswering(
      {'/games/432': definitiveEdition},
      ({search}) => ({
        results:
          search === 'gta iii'
            ? [{id: 1, name: 'Grand Theft Auto III'}, definitiveEdition]
            : [{id: 2, name: 'Mafia III: Definitive Edition'}],
      }),
    );

    await expect(provider.findGame('GTA 3 Definitive Edition')).resolves.toMatchObject({
      providerGameId: '432',
    });
    expect(
      adapter.mock.calls.map(([config]) => (config.params as SearchParameters).search),
    ).toEqual([
      'GTA 3 Definitive Edition',
      'gta iii definitive edition',
      'gta 3',
      'gta iii',
      undefined,
    ]);
  });

  it('searches for the edition with the full name of the base game it found', async () => {
    const definitiveEdition = {
      id: 432,
      slug: 'grand-theft-auto-iii-the-definitive-edition',
      name: 'Grand Theft Auto III: The Definitive Edition',
    };
    const {provider, adapter} = providerAnswering({'/games/432': definitiveEdition}, ({search}) => {
      if (search === 'Grand Theft Auto III') {
        return {results: [{id: 3, name: 'Grand Theft Auto III'}, definitiveEdition]};
      }
      return {
        results:
          search === 'gta 3'
            ? [
                {id: 3, name: 'Grand Theft Auto III'},
                {id: 4, name: 'Arma 3'},
              ]
            : [{id: 2, name: 'Mafia III: Definitive Edition'}],
      };
    });

    await expect(provider.findGame('GTA 3 Definitive Edition')).resolves.toMatchObject({
      providerGameId: '432',
    });
    expect(
      adapter.mock.calls.map(([config]) => (config.params as SearchParameters).search),
    ).toEqual([
      'GTA 3 Definitive Edition',
      'gta iii definitive edition',
      'gta 3',
      'gta iii',
      'Grand Theft Auto III',
      undefined,
    ]);
  });

  it('searches again with the number spelled as a roman numeral', async () => {
    const {provider} = providerAnswering(
      {
        '/games/432': {
          id: 432,
          slug: 'gta-iii-definitive',
          name: 'Grand Theft Auto III – The Definitive Edition',
        },
      },
      ({search}) => ({
        results:
          search === 'gta iii definitive edition'
            ? [{id: 432, name: 'Grand Theft Auto III – The Definitive Edition'}]
            : [{id: 1, name: 'Mafia III: Definitive Edition'}],
      }),
    );

    await expect(provider.findGame('GTA 3 Definitive Edition')).resolves.toMatchObject({
      providerGameId: '432',
      metadata: {name: 'Grand Theft Auto III – The Definitive Edition'},
    });
  });

  it('leaves out what RAWG does not know about a game', async () => {
    const {provider} = providerAnswering({
      '/games': {results: [{id: 2, name: 'Celeste'}]},
      '/games/2': {id: 2, slug: 'celeste', name: 'Celeste', released: null, rating: 0},
    });

    await expect(provider.findGame('Celeste')).resolves.toMatchObject({
      metadata: {genres: [], developers: [], releaseYear: null, description: null, rating: null},
      bannerImageUrl: null,
    });
  });

  it('leaves out a banner that is not served over https', async () => {
    const {provider} = providerAnswering({
      '/games/2': {
        id: 2,
        slug: 'celeste',
        name: 'Celeste',
        background_image: 'http://media.rawg.io/media/games/celeste.jpg',
      },
    });

    await expect(provider.readGame('2')).resolves.toMatchObject({bannerImageUrl: null});
  });

  it('rejects when RAWG cannot be reached', async () => {
    const {provider} = providerAnswering({});

    await expect(provider.findGame('Celeste')).rejects.toThrow();
    await expect(provider.searchGames('Celeste')).rejects.toThrow();
  });

  it('lists every search result as a game to choose from', async () => {
    const {provider} = providerAnswering({
      '/games': {
        results: [
          {id: 9767, name: 'Hollow Knight', released: '2017-02-23', genres: hollowKnight.genres},
          {id: 4, name: 'Hollow', released: null},
        ],
      },
    });

    await expect(provider.searchGames('hollow')).resolves.toEqual([
      {
        providerGameId: '9767',
        name: 'Hollow Knight',
        releaseYear: 2017,
        genres: ['Action', 'Indie'],
      },
      {providerGameId: '4', name: 'Hollow', releaseYear: null, genres: []},
    ]);
  });

  it('reads the details of the game chosen by its id', async () => {
    const {provider} = providerAnswering({'/games/9767': hollowKnight});

    await expect(provider.readGame('9767')).resolves.toMatchObject({
      providerGameId: '9767',
      sourceUrl: 'https://rawg.io/games/hollow-knight',
      metadata: {name: 'Hollow Knight', developers: ['Team Cherry']},
    });
  });
});
