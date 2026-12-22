import {beforeEach, describe, expect, it} from 'vitest';
import type {GameInformation} from '../../shared/model/game-information';
import {createInMemoryLibrary} from '../testing/in-memory-library';
import {editGameInformation} from './edit-game-information';

const now = new Date('2026-12-22T12:00:00Z');
const unknownGameId = 999;

const hades: GameInformation = {
  name: 'Hades',
  genres: ['Action', 'RPG'],
  developers: ['Supergiant Games'],
  releaseYear: 2020,
  description: 'Defy the god of the dead.',
};

let library: Awaited<ReturnType<typeof createInMemoryLibrary>>;
let gameId: number;

function matchWith(information: GameInformation): void {
  library.metadata.saveProviderGame(
    gameId,
    'rawg',
    {
      providerGameId: '274755',
      sourceUrl: 'https://rawg.io/games/hades',
      metadata: {...information, provider: 'rawg', rating: 4.4},
      bannerImageUrl: null,
      rawData: {},
    },
    now,
  );
}

function shownGame() {
  return library.games.list().find(game => game.id === gameId);
}

describe('information the user edits', () => {
  beforeEach(async () => {
    library = await createInMemoryLibrary();
    gameId = library.games.addLocalGame({
      libraryFolderId: null,
      gameFolderPath: '/games/hades-v1.2',
      executablePath: '/games/hades-v1.2/Hades.exe',
      addedAt: now,
    });
  });

  it('shows what the user wrote and remembers the original', () => {
    matchWith(hades);

    const result = editGameInformation(library, gameId, {...hades, name: 'Hades (GOG)'});

    expect(result).toEqual({ok: true, value: undefined});
    expect(shownGame()).toMatchObject({...hades, name: 'Hades (GOG)', originalInformation: hades});
    expect(library.libraryChanged).toHaveBeenCalledOnce();
  });

  it('completes a game the provider does not have', () => {
    editGameInformation(library, gameId, hades);

    expect(shownGame()).toMatchObject({
      ...hades,
      metadata: null,
      originalInformation: {name: 'hades-v1.2', genres: [], releaseYear: null},
    });
  });

  it('keeps the edits when another match arrives, and updates every other field', () => {
    matchWith(hades);
    editGameInformation(library, gameId, {...hades, releaseYear: 2018});

    matchWith({...hades, name: 'Hades II', releaseYear: 2025});

    expect(shownGame()).toMatchObject({name: 'Hades II', releaseYear: 2018});
  });

  it('keeps a field the user emptied', () => {
    matchWith(hades);

    editGameInformation(library, gameId, {...hades, genres: [], description: null});

    expect(shownGame()).toMatchObject({genres: [], description: null});
  });

  it('follows the provider again once the original is restored', () => {
    matchWith(hades);
    editGameInformation(library, gameId, {...hades, name: 'Otro nombre'});
    editGameInformation(library, gameId, hades);

    matchWith({...hades, name: 'Hades II'});

    expect(shownGame()?.name).toBe('Hades II');
  });

  it('refuses a game that is not in the library', () => {
    expect(editGameInformation(library, unknownGameId, hades)).toEqual({
      ok: false,
      error: {code: 'unknownGame'},
    });
  });
});
