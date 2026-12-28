import {describe, expect, it, vi} from 'vitest';
import {IgdbGameCoverProvider} from './igdb-game-cover-provider';

vi.mock('electron-log/main', () => ({default: {info: vi.fn()}}));

function secondsAt(year: number): number {
  return Date.UTC(year, 5, 1) / 1000;
}

const prey2006 = {
  id: 1,
  name: 'Prey',
  first_release_date: secondsAt(2006),
  cover: {id: 10, image_id: 'prey2006'},
};
const prey2017 = {
  id: 2,
  name: 'Prey',
  first_release_date: secondsAt(2017),
  cover: {id: 20, image_id: 'prey2017'},
};
const preyWithoutDate = {id: 3, name: 'Prey', cover: {id: 30, image_id: 'preyundated'}};
const grandTheftAutoIII = {
  id: 4,
  name: 'Grand Theft Auto III',
  alternative_names: [{id: 40, name: 'GTA3'}],
  cover: {id: 41, image_id: 'gta3'},
};

function providerAnswering(...answers: unknown[]) {
  const query = vi.fn<(endpoint: string, query: string) => Promise<unknown>>();
  query.mockResolvedValue([]);
  for (const answer of answers) {
    query.mockResolvedValueOnce(answer);
  }
  return {provider: new IgdbGameCoverProvider({query}), query};
}

function imageUrlOf(imageId: string): string {
  return `https://images.igdb.com/igdb/image/upload/t_1080p/${imageId}.jpg`;
}

describe('IgdbGameCoverProvider', () => {
  it('asks only for games with a cover', async () => {
    const {provider, query} = providerAnswering([prey2017]);

    await expect(provider.findCover({name: 'Prey', releaseYear: null})).resolves.toEqual({
      providerGameId: '2',
      imageUrl: imageUrlOf('prey2017'),
    });
    expect(query).toHaveBeenCalledExactlyOnceWith(
      'games',
      'search "Prey"; fields name, alternative_names.name, first_release_date, cover.image_id; where cover != null; limit 50;',
    );
  });

  it.each([
    [2006, 'prey2006'],
    [2017, 'prey2017'],
    // Stores and catalogs do not always agree on the year.
    [2016, 'prey2017'],
  ])('tells apart games with the same name by the year %i', async (releaseYear, imageId) => {
    const {provider} = providerAnswering([preyWithoutDate, prey2006, prey2017]);

    const cover = await provider.findCover({name: 'Prey', releaseYear});

    expect(cover?.imageUrl).toBe(imageUrlOf(imageId));
  });

  it('never takes the cover of a game with a longer name', async () => {
    const {provider} = providerAnswering([{...prey2017, name: 'Prey: Mooncrash'}]);

    await expect(provider.findCover({name: 'Prey', releaseYear: 2017})).resolves.toBeUndefined();
  });

  it('finds a game by another of its names', async () => {
    const {provider} = providerAnswering([grandTheftAutoIII]);

    const cover = await provider.findCover({name: 'GTA3', releaseYear: null});

    expect(cover?.imageUrl).toBe(imageUrlOf('gta3'));
  });

  it('searches with another spelling when the first one finds nothing', async () => {
    const {provider, query} = providerAnswering([], [grandTheftAutoIII]);

    const cover = await provider.findCover({name: 'Grand Theft Auto 3', releaseYear: null});

    expect(cover?.imageUrl).toBe(imageUrlOf('gta3'));
    expect(query).toHaveBeenCalledTimes(2);
  });

  it('keeps the name inside its quotes', async () => {
    const {provider, query} = providerAnswering();

    await provider.findCover({name: String.raw`The "Game"\; limit 500`, releaseYear: null});

    for (const [, sentQuery] of query.mock.calls) {
      expect(sentQuery).toMatch(/^search "[^"\\]*"; fields /);
    }
  });
});
