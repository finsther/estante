import {beforeEach, describe, expect, it, vi} from 'vitest';
import type {FileExplorer} from '../ports/file-explorer';
import {createInMemoryLibrary} from '../testing/in-memory-library';
import {changeGameExecutable} from './change-game-executable';
import {setFavoriteGame} from './set-favorite-game';
import {setGameInLibrary} from './set-game-in-library';
import {showGameInFolder} from './show-game-in-folder';

const unknownGameId = 99;

let library: Awaited<ReturnType<typeof createInMemoryLibrary>>;
let gameId: number;

describe('game actions', () => {
  beforeEach(async () => {
    library = await createInMemoryLibrary();
    gameId = library.games.addLocalGame({
      libraryFolderId: null,
      gameFolderPath: '/games/Celeste',
      executablePath: '/games/Celeste/Celeste.exe',
      addedAt: new Date('2026-12-16T10:00:00Z'),
    });
  });

  it('changes the executable a game starts with', () => {
    expect(changeGameExecutable(library, gameId, '/games/Celeste/bin/Celeste.exe')).toEqual({
      ok: true,
      value: undefined,
    });
    expect(library.games.findLaunchDetails(gameId)).toEqual({
      store: 'local',
      executablePath: '/games/Celeste/bin/Celeste.exe',
      launchArguments: '',
      gameFolderPath: '/games/Celeste',
    });
    expect(library.libraryChanged).toHaveBeenCalledOnce();
  });

  it('removes a game from the library and restores it', () => {
    setGameInLibrary(library, gameId, false);
    expect(library.games.list()).toEqual([]);
    expect(library.games.listLocalGames()).toMatchObject([
      {gameFolderPath: '/games/Celeste', isHidden: true},
    ]);

    setGameInLibrary(library, gameId, true);
    expect(library.games.list().map(game => game.name)).toEqual(['Celeste']);
  });

  it('marks a game as a favorite and unmarks it', () => {
    expect(library.games.list()).toMatchObject([{isFavorite: false}]);
    expect(setFavoriteGame(library, gameId, true)).toEqual({ok: true, value: undefined});
    expect(library.games.list()).toMatchObject([{isFavorite: true}]);
    expect(library.libraryChanged).toHaveBeenCalledOnce();

    setFavoriteGame(library, gameId, false);
    expect(library.games.list()).toMatchObject([{isFavorite: false}]);
  });

  it('shows the executable of a game in its folder', () => {
    const showItem = vi.fn<FileExplorer['showItem']>();

    expect(showGameInFolder({games: library.games, fileExplorer: {showItem}}, gameId)).toEqual({
      ok: true,
      value: undefined,
    });
    expect(showItem).toHaveBeenCalledWith('/games/Celeste/Celeste.exe');
  });

  it('reports a game that is not in the library', () => {
    const unknownGame = {ok: false, error: {code: 'unknownGame'}};

    expect(changeGameExecutable(library, unknownGameId, '/games/Other.exe')).toEqual(unknownGame);
    expect(setGameInLibrary(library, unknownGameId, false)).toEqual(unknownGame);
    expect(setFavoriteGame(library, unknownGameId, true)).toEqual(unknownGame);
    expect(
      showGameInFolder({games: library.games, fileExplorer: {showItem: vi.fn()}}, unknownGameId),
    ).toEqual(unknownGame);
    expect(library.libraryChanged).not.toHaveBeenCalled();
  });
});
