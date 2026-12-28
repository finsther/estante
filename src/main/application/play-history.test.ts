import {describe, expect, it} from 'vitest';
import {createInMemoryLibrary} from '../testing/in-memory-library';

async function createLibraryWith(...names: string[]) {
  const library = await createInMemoryLibrary();
  const gameIds = names.map(name =>
    library.games.addLocalGame({
      libraryFolderId: null,
      gameFolderPath: `/games/${name}`,
      executablePath: `/games/${name}/${name}.exe`,
      addedAt: new Date('2026-12-16T10:00:00Z'),
    }),
  );
  return {library, gameIds};
}

describe('play history', () => {
  it('lists the saved sessions from the oldest to the newest', async () => {
    const {library, gameIds} = await createLibraryWith('Celeste');
    const [gameId = 0] = gameIds;
    const later = {
      startedAt: new Date('2026-12-21T10:00Z'),
      endedAt: new Date('2026-12-21T11:00Z'),
    };
    const earlier = {
      startedAt: new Date('2026-12-20T10:00Z'),
      endedAt: new Date('2026-12-20T10:30Z'),
    };
    library.sessions.start(gameId, later.startedAt, later.endedAt);
    library.sessions.start(gameId, earlier.startedAt, earlier.endedAt);

    expect(library.sessions.list()).toEqual([
      {gameId, ...earlier},
      {gameId, ...later},
    ]);
  });

  it('keeps a played game that left the library and leaves out the ones never played', async () => {
    const {library, gameIds} = await createLibraryWith('Celeste', 'Hades');
    const [celesteId = 0] = gameIds;
    library.sessions.start(celesteId, new Date('2026-12-20T10:00Z'), new Date('2026-12-20T10:30Z'));
    library.games.setHidden(celesteId, true);

    expect(library.games.list().map(game => game.name)).toEqual(['Hades']);
    expect(library.games.listPlayed()).toEqual([
      {id: celesteId, name: 'Celeste', coverUrl: null, bannerUrl: null},
    ]);
  });
});
