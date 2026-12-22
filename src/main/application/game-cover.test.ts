import {beforeEach, describe, expect, it, vi} from 'vitest';
import type {CoverImageReader} from '../ports/cover-image-reader';
import type {ImageFileStore} from '../ports/image-file-store';
import {createInMemoryLibrary} from '../testing/in-memory-library';
import {removeGameCover, setGameCover, type GameCoverDependencies} from './game-cover';

const firstSave = new Date('2026-12-21T12:00:00Z');
const secondSave = new Date('2026-12-21T12:05:00Z');
const jpegBytes = new Uint8Array([0xff, 0xd8, 0xff]);
const coverPath = '/Imágenes/hades.jpg';
const unknownGameId = 999;

let library: Awaited<ReturnType<typeof createInMemoryLibrary>>;
let gameId: number;
let now: Date;
const read = vi.fn<CoverImageReader['read']>();
const save = vi.fn<ImageFileStore['save']>();
const remove = vi.fn<ImageFileStore['remove']>();

function dependencies(): GameCoverDependencies {
  return {
    games: library.games,
    images: library.images,
    coverImages: {read},
    files: {save, remove},
    events: library.events,
    clock: () => now,
  };
}

function coverFileName(savedAt: Date): string {
  return `cover-${String(gameId)}-${String(savedAt.getTime())}.jpg`;
}

function coverUrlOfGame() {
  return library.games.list().find(game => game.id === gameId)?.coverUrl;
}

describe('game covers', () => {
  beforeEach(async () => {
    library = await createInMemoryLibrary();
    gameId = library.games.addLocalGame({
      libraryFolderId: null,
      gameFolderPath: '/games/Hades',
      executablePath: '/games/Hades/Hades.exe',
      addedAt: firstSave,
    });
    now = firstSave;
    read.mockReset().mockResolvedValue({bytes: jpegBytes, extension: 'jpg'});
    save.mockReset().mockResolvedValue();
    remove.mockReset().mockResolvedValue();
  });

  it('saves the chosen image as the cover and shows it in the library', async () => {
    const result = await setGameCover(dependencies(), gameId, coverPath);

    expect(result).toEqual({ok: true, value: undefined});
    expect(read).toHaveBeenCalledWith(coverPath);
    expect(save).toHaveBeenCalledWith(coverFileName(firstSave), jpegBytes);
    expect(coverUrlOfGame()).toBe(`estante-image://saved/${coverFileName(firstSave)}`);
    expect(library.libraryChanged).toHaveBeenCalledOnce();
  });

  it('deletes the file of the cover it replaces', async () => {
    await setGameCover(dependencies(), gameId, coverPath);
    now = secondSave;

    await setGameCover(dependencies(), gameId, coverPath);

    expect(remove).toHaveBeenCalledExactlyOnceWith(coverFileName(firstSave));
    expect(coverUrlOfGame()).toBe(`estante-image://saved/${coverFileName(secondSave)}`);
  });

  it('keeps the current cover when the file is not an image', async () => {
    await setGameCover(dependencies(), gameId, coverPath);
    read.mockResolvedValue(undefined);
    now = secondSave;

    const result = await setGameCover(dependencies(), gameId, '/Documentos/notas.txt');

    expect(result).toEqual({ok: false, error: {code: 'unreadableImage'}});
    expect(save).toHaveBeenCalledOnce();
    expect(coverUrlOfGame()).toBe(`estante-image://saved/${coverFileName(firstSave)}`);
  });

  it('removes the cover and its file', async () => {
    await setGameCover(dependencies(), gameId, coverPath);
    library.libraryChanged.mockClear();

    const result = await removeGameCover(dependencies(), gameId);

    expect(result).toEqual({ok: true, value: undefined});
    expect(remove).toHaveBeenCalledWith(coverFileName(firstSave));
    expect(coverUrlOfGame()).toBeNull();
    expect(library.libraryChanged).toHaveBeenCalledOnce();
  });

  it('refuses a game that is not in the library', async () => {
    expect(await setGameCover(dependencies(), unknownGameId, coverPath)).toEqual({
      ok: false,
      error: {code: 'unknownGame'},
    });
    expect(await removeGameCover(dependencies(), unknownGameId)).toEqual({
      ok: false,
      error: {code: 'unknownGame'},
    });
    expect(read).not.toHaveBeenCalled();
  });
});
