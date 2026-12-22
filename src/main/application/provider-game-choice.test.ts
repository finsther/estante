import {beforeEach, describe, expect, it, vi} from 'vitest';
import type {GameMetadataProvider, ProviderGame} from '../ports/game-metadata-provider';
import {createInMemoryLibrary} from '../testing/in-memory-library';
import {chooseProviderGame} from './choose-provider-game';
import {searchProviderGames} from './search-provider-games';

const chosenAt = new Date('2026-12-20T10:00:00Z');
const unknownGameId = 99;

const neverness: ProviderGame = {
  providerGameId: '993251',
  sourceUrl: 'https://rawg.io/games/neverness-to-everness',
  metadata: {
    provider: 'rawg',
    name: 'Neverness to Everness',
    genres: ['RPG'],
    developers: ['Hotta Studio'],
    releaseYear: 2025,
    description: null,
    rating: null,
  },
  bannerImageUrl: 'https://media.rawg.io/media/screenshots/ece/neverness.jpg',
  rawData: {id: 993251},
};

let library: Awaited<ReturnType<typeof createInMemoryLibrary>>;
let gameId: number;
const searchGames = vi.fn<GameMetadataProvider['searchGames']>();
const readGame = vi.fn<GameMetadataProvider['readGame']>();
const metadataProvider: GameMetadataProvider = {
  id: 'rawg',
  findGame: vi.fn(),
  searchGames,
  readGame,
};

function choose(providerGameId: string, chosenGameId = gameId) {
  return chooseProviderGame(
    {...library, metadataProviders: {current: () => metadataProvider}, clock: () => chosenAt},
    chosenGameId,
    'rawg',
    providerGameId,
  );
}

describe('choosing the provider game', () => {
  beforeEach(async () => {
    library = await createInMemoryLibrary();
    gameId = library.games.addLocalGame({
      libraryFolderId: null,
      gameFolderPath: '/games/NTEGlobal',
      executablePath: '/games/NTEGlobal/NTE.exe',
      addedAt: chosenAt,
    });
    searchGames.mockReset();
    readGame.mockReset();
  });

  it('searches the provider for the games to choose from', async () => {
    const candidates = [
      {providerGameId: '993251', name: 'Neverness to Everness', releaseYear: 2025, genres: ['RPG']},
    ];
    searchGames.mockResolvedValue(candidates);

    await expect(
      searchProviderGames(
        {metadataProviders: {current: () => metadataProvider}},
        'rawg',
        'neverness',
      ),
    ).resolves.toEqual({
      ok: true,
      value: candidates,
    });
    expect(searchGames).toHaveBeenCalledWith('neverness');
  });

  it('shows the chosen game with its name and details', async () => {
    readGame.mockResolvedValue(neverness);

    await expect(choose('993251')).resolves.toEqual({ok: true, value: undefined});

    expect(readGame).toHaveBeenCalledWith('993251');
    expect(library.games.list()).toMatchObject([
      {
        name: 'Neverness to Everness',
        developers: ['Hotta Studio'],
        metadata: {providerGameId: '993251'},
      },
    ]);
    expect(library.metadata.findSourceUrl(gameId, 'rawg')).toBe(neverness.sourceUrl);
    expect(library.libraryChanged).toHaveBeenCalledOnce();
  });

  it('keeps the chosen game out of the games awaiting metadata', async () => {
    readGame.mockResolvedValue(neverness);

    await choose('993251');

    expect(library.metadata.listGamesAwaitingMetadata('rawg', new Date('2027-12-20'))).toEqual([]);
  });

  it('reports a game that is not in the library', async () => {
    await expect(choose('993251', unknownGameId)).resolves.toEqual({
      ok: false,
      error: {code: 'unknownGame'},
    });
    expect(readGame).not.toHaveBeenCalled();
  });

  it('reports that there is no provider when Estante was built without its key', async () => {
    const unavailable = {ok: false, error: {code: 'providerUnavailable'}};

    await expect(
      searchProviderGames({metadataProviders: {current: () => undefined}}, 'rawg', 'nte'),
    ).resolves.toEqual(unavailable);
    await expect(
      chooseProviderGame(
        {...library, metadataProviders: {current: () => undefined}, clock: () => chosenAt},
        gameId,
        'rawg',
        '1',
      ),
    ).resolves.toEqual(unavailable);
  });

  it('rejects when the provider cannot be reached, leaving the game as it was', async () => {
    readGame.mockRejectedValue(new Error('timeout of 30000ms exceeded'));

    await expect(choose('993251')).rejects.toThrow();
    expect(library.games.list()).toMatchObject([{name: 'NTEGlobal', metadata: null}]);
  });
});
