import {beforeEach, describe, expect, it, vi} from 'vitest';
import type {ProviderGame} from '../ports/game-metadata-provider';
import type {ProviderImageKind} from '../ports/game-image-repository';
import type {ImageDownloader} from '../ports/image-downloader';
import type {ImageFileStore} from '../ports/image-file-store';
import {createInMemoryLibrary} from '../testing/in-memory-library';
import {createDownloadProviderImages} from './download-provider-images';

const savedAt = new Date('2026-12-21T12:00:00Z');
const hadesBannerUrl = 'https://media.rawg.io/media/games/1f4/hades.jpg';
const hadesIiBannerUrl = 'https://media.rawg.io/media/games/2a3/hades-ii.jpg';
const hadesCoverUrl = 'https://images.igdb.com/igdb/image/upload/t_1080p/hadescover.jpg';
const jpegBytes = new Uint8Array([0xff, 0xd8, 0xff]);

function providerGame(providerGameId: string, bannerImageUrl: string | null): ProviderGame {
  return {
    providerGameId,
    sourceUrl: `https://rawg.io/games/${providerGameId}`,
    metadata: {
      provider: 'rawg',
      name: 'Hades',
      genres: [],
      developers: [],
      releaseYear: null,
      description: null,
      rating: null,
    },
    bannerImageUrl,
    rawData: {},
  };
}

let library: Awaited<ReturnType<typeof createInMemoryLibrary>>;
let gameId: number;
let now: Date;
const download = vi.fn<ImageDownloader['download']>();
const save = vi.fn<ImageFileStore['save']>();
const remove = vi.fn<ImageFileStore['remove']>();

function createDownload(kind: ProviderImageKind = 'banner') {
  return createDownloadProviderImages({
    kind,
    images: library.images,
    downloader: {download},
    files: {save, remove},
    events: library.events,
    clock: () => now,
  });
}

function matchGame(bannerImageUrl: string | null, providerGameId = '274755') {
  library.metadata.saveProviderGame(
    gameId,
    'rawg',
    providerGame(providerGameId, bannerImageUrl),
    savedAt,
  );
}

function bannerUrlOfGame() {
  return library.games.list().find(game => game.id === gameId)?.bannerUrl;
}

describe('downloading the images of the providers', () => {
  beforeEach(async () => {
    library = await createInMemoryLibrary();
    gameId = library.games.addLocalGame({
      libraryFolderId: null,
      gameFolderPath: '/games/Hades',
      executablePath: '/games/Hades/Hades.exe',
      addedAt: savedAt,
    });
    now = savedAt;
    download.mockReset().mockResolvedValue({bytes: jpegBytes, fileExtension: 'jpg'});
    save.mockReset().mockResolvedValue();
    remove.mockReset().mockResolvedValue();
  });

  it('saves the banner of a matched game and shows it in the library', async () => {
    matchGame(hadesBannerUrl);

    await createDownload()();

    const fileName = `banner-${String(gameId)}-${String(savedAt.getTime())}.jpg`;
    expect(download).toHaveBeenCalledWith(hadesBannerUrl);
    expect(save).toHaveBeenCalledWith(fileName, jpegBytes);
    expect(bannerUrlOfGame()).toBe(`estante-image://saved/${fileName}`);
    expect(library.libraryChanged).toHaveBeenCalledOnce();
  });

  it('downloads each banner once', async () => {
    matchGame(hadesBannerUrl);

    await createDownload()();
    await createDownload()();

    expect(download).toHaveBeenCalledOnce();
  });

  it('skips games without a banner and games removed from the library', async () => {
    matchGame(null);
    await createDownload()();

    matchGame(hadesBannerUrl);
    library.games.setHidden(gameId, true);
    await createDownload()();

    expect(download).not.toHaveBeenCalled();
    expect(bannerUrlOfGame()).toBeUndefined();
  });

  it('replaces the banner when the game is matched to another provider game', async () => {
    matchGame(hadesBannerUrl);
    await createDownload()();
    const firstFileName = `banner-${String(gameId)}-${String(savedAt.getTime())}.jpg`;

    matchGame(hadesIiBannerUrl, '980');
    expect(bannerUrlOfGame()).toBeNull();
    now = new Date('2026-12-22T12:00:00Z');
    await createDownload()();

    expect(download).toHaveBeenLastCalledWith(hadesIiBannerUrl);
    expect(bannerUrlOfGame()).toBe(
      `estante-image://saved/banner-${String(gameId)}-${String(now.getTime())}.jpg`,
    );
    expect(remove).toHaveBeenCalledWith(firstFileName);
  });

  it('tries again later when the address serves no image', async () => {
    matchGame(hadesBannerUrl);
    download.mockResolvedValueOnce(undefined);

    await createDownload()();
    expect(save).not.toHaveBeenCalled();
    expect(bannerUrlOfGame()).toBeNull();

    await createDownload()();
    expect(bannerUrlOfGame()).not.toBeNull();
  });

  it('rejects when the image server cannot be reached and leaves the banner awaiting', async () => {
    matchGame(hadesBannerUrl);
    download.mockRejectedValueOnce(new Error('getaddrinfo ENOTFOUND media.rawg.io'));

    await expect(createDownload()()).rejects.toThrow('ENOTFOUND');
    expect(bannerUrlOfGame()).toBeNull();
    expect(library.libraryChanged).not.toHaveBeenCalled();
  });

  it('saves the cover found for a game apart from its banner', async () => {
    matchGame(hadesBannerUrl);
    library.covers.saveSearch(gameId, {
      searchedGame: {name: 'Hades', releaseYear: null},
      searchedAt: savedAt,
      cover: {providerGameId: '113112', imageUrl: hadesCoverUrl},
    });

    await createDownload('cover')();
    await createDownload('cover')();

    expect(download).toHaveBeenCalledExactlyOnceWith(hadesCoverUrl);
    expect(library.games.list()).toMatchObject([
      {
        coverUrl: `estante-image://saved/provider-cover-${String(gameId)}-${String(savedAt.getTime())}.jpg`,
        bannerUrl: null,
      },
    ]);
  });
});
