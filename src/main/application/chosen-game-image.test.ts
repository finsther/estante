import {beforeEach, describe, expect, it, vi} from 'vitest';
import type {ChosenImageReader} from '../ports/chosen-image-reader';
import type {ImageFileStore} from '../ports/image-file-store';
import {createInMemoryLibrary} from '../testing/in-memory-library';
import {
  chooseGameImage,
  removeChosenGameImage,
  type ChosenGameImageDependencies,
} from './chosen-game-image';

const firstSave = new Date('2026-12-21T12:00:00Z');
const secondSave = new Date('2026-12-21T12:05:00Z');
const jpegBytes = new Uint8Array([0xff, 0xd8, 0xff]);
const imagePath = '/Imágenes/hades.jpg';
const providerBannerUrl = 'https://media.rawg.io/media/games/1f4/hades.jpg';
const providerBannerFileName = 'banner-1-1.jpg';
const providerCoverUrl = 'https://images.igdb.com/igdb/image/upload/t_1080p/hadescover.jpg';
const providerCoverFileName = 'provider-cover-1-1.jpg';
const unknownGameId = 999;

let library: Awaited<ReturnType<typeof createInMemoryLibrary>>;
let gameId: number;
let now: Date;
const read = vi.fn<ChosenImageReader['read']>();
const save = vi.fn<ImageFileStore['save']>();
const remove = vi.fn<ImageFileStore['remove']>();

function dependencies(): ChosenGameImageDependencies {
  return {
    games: library.games,
    images: library.images,
    chosenImages: {read},
    files: {save, remove},
    events: library.events,
    clock: () => now,
  };
}

function shownGame() {
  return library.games.list().find(game => game.id === gameId);
}

function savedUrl(fileName: string): string {
  return `estante-image://saved/${fileName}`;
}

function giveProviderBanner(): void {
  library.metadata.saveProviderGame(
    gameId,
    'rawg',
    {
      providerGameId: '274755',
      sourceUrl: 'https://rawg.io/games/hades',
      metadata: {
        provider: 'rawg',
        name: 'Hades',
        genres: [],
        developers: [],
        releaseYear: null,
        description: null,
        rating: null,
      },
      bannerImageUrl: providerBannerUrl,
      rawData: {},
    },
    firstSave,
  );
  library.images.saveProviderImage(gameId, 'banner', {
    sourceUrl: providerBannerUrl,
    fileName: providerBannerFileName,
    savedAt: firstSave,
  });
}

function giveProviderCover(): void {
  library.covers.saveSearch(gameId, {
    searchedGame: {name: 'Hades', releaseYear: null},
    searchedAt: firstSave,
    cover: {providerGameId: '113112', imageUrl: providerCoverUrl},
  });
  library.images.saveProviderImage(gameId, 'cover', {
    sourceUrl: providerCoverUrl,
    fileName: providerCoverFileName,
    savedAt: firstSave,
  });
}

describe('images the user chooses', () => {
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

  it('saves the chosen cover, small enough for a cover, and shows it in the library', async () => {
    const result = await chooseGameImage(dependencies(), gameId, 'cover', imagePath);

    const fileName = `cover-${String(gameId)}-${String(firstSave.getTime())}.jpg`;
    expect(result).toEqual({ok: true, value: undefined});
    expect(read).toHaveBeenCalledWith(imagePath, 800);
    expect(save).toHaveBeenCalledWith(fileName, jpegBytes);
    expect(shownGame()?.coverUrl).toBe(savedUrl(fileName));
    expect(library.libraryChanged).toHaveBeenCalledOnce();
  });

  it('deletes the file of the image it replaces', async () => {
    await chooseGameImage(dependencies(), gameId, 'cover', imagePath);
    now = secondSave;

    await chooseGameImage(dependencies(), gameId, 'cover', imagePath);

    expect(remove).toHaveBeenCalledExactlyOnceWith(
      `cover-${String(gameId)}-${String(firstSave.getTime())}.jpg`,
    );
  });

  it('keeps the current image when the file is not an image', async () => {
    await chooseGameImage(dependencies(), gameId, 'cover', imagePath);
    const coverUrl = shownGame()?.coverUrl;
    read.mockResolvedValue(undefined);

    const result = await chooseGameImage(dependencies(), gameId, 'cover', '/notas.txt');

    expect(result).toEqual({ok: false, error: {code: 'unreadableImage'}});
    expect(save).toHaveBeenCalledOnce();
    expect(shownGame()?.coverUrl).toBe(coverUrl);
  });

  it("shows the chosen cover instead of the provider's and brings it back when removed", async () => {
    giveProviderCover();
    expect(shownGame()).toMatchObject({
      coverUrl: savedUrl(providerCoverFileName),
      isCoverChosen: false,
      hasProviderCover: true,
    });

    await chooseGameImage(dependencies(), gameId, 'cover', imagePath);

    expect(shownGame()).toMatchObject({isCoverChosen: true, hasProviderCover: true});
    expect(shownGame()?.coverUrl).not.toBe(savedUrl(providerCoverFileName));
    expect(remove).not.toHaveBeenCalled();

    await removeChosenGameImage(dependencies(), gameId, 'cover');

    expect(shownGame()).toMatchObject({
      coverUrl: savedUrl(providerCoverFileName),
      isCoverChosen: false,
    });
  });

  it("shows the chosen banner instead of the provider's and brings it back when removed", async () => {
    giveProviderBanner();
    expect(shownGame()).toMatchObject({
      bannerUrl: savedUrl(providerBannerFileName),
      isBannerChosen: false,
      hasProviderBanner: true,
    });

    await chooseGameImage(dependencies(), gameId, 'banner', imagePath);

    const fileName = `chosen-banner-${String(gameId)}-${String(firstSave.getTime())}.jpg`;
    expect(read).toHaveBeenCalledWith(imagePath, 2560);
    expect(shownGame()).toMatchObject({
      bannerUrl: savedUrl(fileName),
      isBannerChosen: true,
      hasProviderBanner: true,
    });

    await removeChosenGameImage(dependencies(), gameId, 'banner');

    expect(remove).toHaveBeenCalledWith(fileName);
    expect(shownGame()).toMatchObject({
      bannerUrl: savedUrl(providerBannerFileName),
      isBannerChosen: false,
    });
  });

  it('removes a cover without touching the banner', async () => {
    giveProviderBanner();
    await chooseGameImage(dependencies(), gameId, 'cover', imagePath);
    library.libraryChanged.mockClear();

    const result = await removeChosenGameImage(dependencies(), gameId, 'cover');

    expect(result).toEqual({ok: true, value: undefined});
    expect(shownGame()).toMatchObject({
      coverUrl: null,
      bannerUrl: savedUrl(providerBannerFileName),
    });
    expect(library.libraryChanged).toHaveBeenCalledOnce();
  });

  it('refuses a game that is not in the library', async () => {
    expect(await chooseGameImage(dependencies(), unknownGameId, 'banner', imagePath)).toEqual({
      ok: false,
      error: {code: 'unknownGame'},
    });
    expect(await removeChosenGameImage(dependencies(), unknownGameId, 'banner')).toEqual({
      ok: false,
      error: {code: 'unknownGame'},
    });
    expect(read).not.toHaveBeenCalled();
  });
});
