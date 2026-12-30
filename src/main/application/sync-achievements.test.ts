import {beforeEach, describe, expect, it, vi} from 'vitest';
import type {AchievementCatalog, ListedAchievement} from '../ports/achievement-catalog';
import type {SteamGameAchievements} from '../ports/steam-achievement-files';
import {createInMemoryLibrary} from '../testing/in-memory-library';
import {listGameAchievements, markAchievement, revealAchievement} from './game-achievements';
import {createSyncAchievements, type SyncAchievements} from './sync-achievements';

const start = new Date('2026-12-22T10:00:00Z');
const unlockedAt = new Date('2025-03-04T20:00:00Z');
const day = 24 * 60 * 60 * 1000;

const firstSteps: ListedAchievement = {
  id: 'FIRST_STEPS',
  name: 'Primeros pasos',
  description: 'Sal de la aldea',
  isHidden: false,
};
const theEnd: ListedAchievement = {id: 'THE_END', name: 'Fin', description: null, isHidden: true};
const untouched = {isRevealed: false, markedAt: null, steamUnlock: null, playerPercentage: null};

let library: Awaited<ReturnType<typeof createInMemoryLibrary>>;
let now: Date;
let savedBySteam: Map<string, SteamGameAchievements>;
const findAppId = vi.fn<AchievementCatalog['findAppId']>();
const listAchievements = vi.fn<AchievementCatalog['listAchievements']>();
const listRarities = vi.fn<AchievementCatalog['listRarities']>();
let syncAchievements: SyncAchievements;

function addLocalGame(name: string): number {
  return library.games.addLocalGame({
    libraryFolderId: null,
    gameFolderPath: `/games/${name}`,
    executablePath: `/games/${name}/game.exe`,
    addedAt: start,
  });
}

function addSteamGame(appId: string, name: string): number {
  library.games.saveStoreGames({
    store: 'steam',
    newGames: [{storeGameId: appId, name, gameFolderPath: `/steam/${name}`}],
    updatedGames: [],
    uninstalledGameIds: [],
    addedAt: start,
  });
  const game = library.games.list().find(candidate => candidate.name === name);
  if (game === undefined) {
    throw new Error(`${name} was not added`);
  }
  return game.id;
}

function nameByProvider(gameId: number, name: string): void {
  library.metadata.saveProviderGame(
    gameId,
    'rawg',
    {
      providerGameId: '1',
      sourceUrl: 'https://rawg.io/games/game',
      metadata: {
        provider: 'rawg',
        name,
        genres: [],
        developers: [],
        releaseYear: null,
        description: null,
        rating: null,
      },
      bannerImageUrl: null,
      rawData: {},
    },
    start,
  );
}

function dependencies() {
  return {
    ...library,
    steamAchievementFiles: {read: (appId: string) => Promise.resolve(savedBySteam.get(appId))},
    catalog: {findAppId, listAchievements, listRarities},
    clock: () => now,
  };
}

function achievementsOf(gameId: number) {
  return listGameAchievements(dependencies(), gameId);
}

function progressOf(gameId: number) {
  return library.games.list().find(game => game.id === gameId)?.achievementProgress;
}

beforeEach(async () => {
  library = await createInMemoryLibrary();
  now = start;
  savedBySteam = new Map();
  findAppId.mockReset().mockResolvedValue('500');
  listAchievements.mockReset().mockResolvedValue([firstSteps, theEnd]);
  listRarities.mockReset().mockResolvedValue([]);
  syncAchievements = createSyncAchievements(dependencies());
});

describe('syncAchievements', () => {
  it('finds the list of a local game by its name and does not ask again soon', async () => {
    const gameId = addLocalGame('Celeste');
    await expect(achievementsOf(gameId)).resolves.toEqual({status: 'pending', achievements: []});

    await syncAchievements();
    await syncAchievements();

    expect(findAppId.mock.calls).toEqual([['Celeste']]);
    expect(listAchievements.mock.calls).toEqual([['500']]);
    await expect(achievementsOf(gameId)).resolves.toEqual({
      status: 'found',
      achievements: [
        {...firstSteps, ...untouched},
        {...theEnd, ...untouched},
      ],
    });
    expect(progressOf(gameId)).toEqual({achievedCount: 0, totalCount: 2});
    expect(library.libraryChanged).toHaveBeenCalledOnce();
  });

  it('looks a game that Steam does not have up again after a week', async () => {
    const gameId = addLocalGame('Unknown Game');
    findAppId.mockResolvedValue(undefined);
    await syncAchievements();
    now = new Date(start.getTime() + 6 * day);
    await syncAchievements();

    expect(findAppId).toHaveBeenCalledOnce();
    await expect(achievementsOf(gameId)).resolves.toEqual({status: 'notFound', achievements: []});
    expect(progressOf(gameId)).toBeNull();

    now = new Date(start.getTime() + 7 * day);
    findAppId.mockResolvedValue('500');
    await syncAchievements();

    await expect(achievementsOf(gameId)).resolves.toMatchObject({status: 'found'});
  });

  it('keeps the marks when a newer list replaces the texts and adds achievements', async () => {
    const gameId = addLocalGame('Celeste');
    listAchievements.mockResolvedValueOnce([firstSteps]);
    await syncAchievements();
    markAchievement(dependencies(), gameId, firstSteps.id, true);

    now = new Date(start.getTime() + 8 * day);
    listAchievements.mockResolvedValue([theEnd, {...firstSteps, name: 'Los primeros pasos'}]);
    await syncAchievements();

    expect(findAppId).toHaveBeenCalledOnce();
    await expect(achievementsOf(gameId)).resolves.toMatchObject({
      achievements: [
        {id: 'THE_END', markedAt: null},
        {id: 'FIRST_STEPS', name: 'Los primeros pasos', markedAt: start},
      ],
    });
  });

  it('does not lose the marks to an empty answer', async () => {
    const gameId = addLocalGame('Celeste');
    await syncAchievements();
    markAchievement(dependencies(), gameId, firstSteps.id, true);

    now = new Date(start.getTime() + 8 * day);
    listAchievements.mockResolvedValue([]);
    await syncAchievements();

    expect(progressOf(gameId)).toEqual({achievedCount: 1, totalCount: 2});
  });

  it('keeps the list when the provider only spells the name in full', async () => {
    const gameId = addLocalGame('GTA 3');
    await syncAchievements();
    markAchievement(dependencies(), gameId, firstSteps.id, true);

    nameByProvider(gameId, 'Grand Theft Auto III');
    await syncAchievements();

    expect(findAppId).toHaveBeenCalledOnce();
    expect(progressOf(gameId)).toEqual({achievedCount: 1, totalCount: 2});
  });

  it('keeps the list and the marks when the user renames the game', async () => {
    const gameId = addLocalGame('Celeste');
    await syncAchievements();
    markAchievement(dependencies(), gameId, firstSteps.id, true);

    library.edits.save(gameId, {name: 'Mi montaña'});
    findAppId.mockResolvedValue(undefined);
    await syncAchievements();

    expect(findAppId).toHaveBeenCalledOnce();
    expect(progressOf(gameId)).toEqual({achievedCount: 1, totalCount: 2});
  });

  it('starts over when the user says it is another game', async () => {
    const gameId = addLocalGame('Prey');
    await syncAchievements();
    markAchievement(dependencies(), gameId, firstSteps.id, true);

    nameByProvider(gameId, 'Celeste');
    findAppId.mockResolvedValue('600');
    listAchievements.mockResolvedValue([firstSteps]);
    await syncAchievements();

    expect(findAppId).toHaveBeenLastCalledWith('Celeste');
    expect(progressOf(gameId)).toEqual({achievedCount: 0, totalCount: 1});

    nameByProvider(gameId, 'Not in Steam');
    findAppId.mockResolvedValue(undefined);
    await syncAchievements();

    await expect(achievementsOf(gameId)).resolves.toEqual({status: 'notFound', achievements: []});
  });

  it('takes the list and the unlocks of a Steam game from its files, even offline', async () => {
    const localGameId = addLocalGame('Celeste');
    const steamGameId = addSteamGame('100', 'Hollow Knight');
    findAppId.mockRejectedValue(new Error('offline'));
    savedBySteam.set('100', {
      achievements: [firstSteps, theEnd],
      unlocks: [{achievementId: firstSteps.id, unlockedAt}],
    });

    await expect(syncAchievements()).rejects.toThrow('offline');

    expect(listAchievements).not.toHaveBeenCalled();
    await expect(achievementsOf(steamGameId)).resolves.toMatchObject({
      status: 'found',
      achievements: [
        {id: 'FIRST_STEPS', markedAt: null, steamUnlock: {unlockedAt}},
        {id: 'THE_END', markedAt: null, steamUnlock: null},
      ],
    });
    await expect(achievementsOf(localGameId)).resolves.toMatchObject({status: 'pending'});
  });

  it('goes on with the next games and the rarities when Steam answers wrongly about one', async () => {
    addLocalGame('Broken');
    const gameId = addLocalGame('Celeste');
    listAchievements.mockRejectedValueOnce(new Error('Unexpected answer'));
    listRarities.mockResolvedValue([{achievementId: firstSteps.id, playerPercentage: 12}]);

    await expect(syncAchievements()).rejects.toThrow('Unexpected answer');

    await expect(achievementsOf(gameId)).resolves.toMatchObject({
      status: 'found',
      achievements: [{id: 'FIRST_STEPS', playerPercentage: 12}, {id: 'THE_END'}],
    });
  });

  it('asks Steam for the list of its own game by app when its files do not have it', async () => {
    const gameId = addSteamGame('100', 'Hollow Knight');

    await syncAchievements();

    expect(findAppId).not.toHaveBeenCalled();
    expect(listAchievements).toHaveBeenCalledWith('100');
    expect(progressOf(gameId)).toEqual({achievedCount: 0, totalCount: 2});
  });
});

describe('syncAchievements rarities', () => {
  it('asks how rare the achievements of a Steam game are, which its files do not tell', async () => {
    const gameId = addSteamGame('100', 'Hollow Knight');
    savedBySteam.set('100', {achievements: [firstSteps, theEnd], unlocks: []});
    listRarities.mockResolvedValue([
      {achievementId: firstSteps.id, playerPercentage: 76.6},
      {achievementId: 'NOT_LISTED', playerPercentage: 1},
    ]);

    await syncAchievements();
    await syncAchievements();

    expect(listRarities.mock.calls).toEqual([['100']]);
    await expect(achievementsOf(gameId)).resolves.toMatchObject({
      achievements: [
        {id: 'FIRST_STEPS', playerPercentage: 76.6},
        {id: 'THE_END', playerPercentage: null},
      ],
    });
  });

  it('asks again after a week, and only tells the library when something changed', async () => {
    const gameId = addSteamGame('100', 'Hollow Knight');
    savedBySteam.set('100', {achievements: [firstSteps], unlocks: []});
    listRarities.mockResolvedValue([{achievementId: firstSteps.id, playerPercentage: 12}]);
    await syncAchievements();
    library.libraryChanged.mockClear();

    now = new Date(start.getTime() + 7 * day);
    await syncAchievements();
    expect(listRarities).toHaveBeenCalledTimes(2);
    expect(library.libraryChanged).not.toHaveBeenCalled();

    now = new Date(start.getTime() + 14 * day);
    listRarities.mockResolvedValue([{achievementId: firstSteps.id, playerPercentage: 9.5}]);
    await syncAchievements();
    expect(library.libraryChanged).toHaveBeenCalledOnce();
    await expect(achievementsOf(gameId)).resolves.toMatchObject({
      achievements: [{playerPercentage: 9.5}],
    });
  });

  it('asks again at once when the list brings new achievements, and keeps what it knew', async () => {
    const gameId = addSteamGame('100', 'Hollow Knight');
    savedBySteam.set('100', {achievements: [firstSteps], unlocks: []});
    listRarities.mockResolvedValue([{achievementId: firstSteps.id, playerPercentage: 12}]);
    await syncAchievements();

    savedBySteam.set('100', {achievements: [firstSteps, theEnd], unlocks: []});
    listRarities.mockRejectedValueOnce(new Error('offline'));
    await expect(syncAchievements()).rejects.toThrow('offline');
    await expect(achievementsOf(gameId)).resolves.toMatchObject({
      achievements: [{playerPercentage: 12}, {playerPercentage: null}],
    });

    listRarities.mockResolvedValue([{achievementId: theEnd.id, playerPercentage: 3}]);
    await syncAchievements();
    await expect(achievementsOf(gameId)).resolves.toMatchObject({
      achievements: [{playerPercentage: 12}, {playerPercentage: 3}],
    });
  });

  it('asks nothing about a game without a list', async () => {
    addLocalGame('Unknown Game');
    findAppId.mockResolvedValue(undefined);

    await syncAchievements();

    expect(listRarities).not.toHaveBeenCalled();
  });
});

describe('listGameAchievements', () => {
  it('shows what was just unlocked and tells the library once', async () => {
    const gameId = addSteamGame('100', 'Hollow Knight');
    savedBySteam.set('100', {achievements: [firstSteps, theEnd], unlocks: []});
    await syncAchievements();
    library.libraryChanged.mockClear();

    savedBySteam.set('100', {
      achievements: [firstSteps, theEnd],
      unlocks: [{achievementId: theEnd.id, unlockedAt: null}],
    });
    await achievementsOf(gameId);
    const list = await achievementsOf(gameId);

    expect(list.achievements[1]).toMatchObject({id: 'THE_END', steamUnlock: {unlockedAt: null}});
    expect(library.libraryChanged).toHaveBeenCalledOnce();
  });

  it('keeps an unlock that Steam no longer has in its files', async () => {
    const gameId = addSteamGame('100', 'Hollow Knight');
    savedBySteam.set('100', {
      achievements: [firstSteps],
      unlocks: [{achievementId: firstSteps.id, unlockedAt}],
    });
    await achievementsOf(gameId);

    savedBySteam.set('100', {achievements: [firstSteps], unlocks: []});

    await expect(achievementsOf(gameId)).resolves.toMatchObject({
      achievements: [{steamUnlock: {unlockedAt}}],
    });
  });
});

describe('revealAchievement', () => {
  it('reveals one achievement alone and remembers it when the list is renewed', async () => {
    const gameId = addLocalGame('Celeste');
    const secret: ListedAchievement = {...theEnd, id: 'SECRET'};
    listAchievements.mockResolvedValue([theEnd, secret]);
    await syncAchievements();

    expect(revealAchievement(dependencies(), gameId, theEnd.id, true).ok).toBe(true);
    now = new Date(start.getTime() + 8 * day);
    await syncAchievements();

    expect(listAchievements).toHaveBeenCalledTimes(2);
    await expect(achievementsOf(gameId)).resolves.toMatchObject({
      achievements: [
        {id: 'THE_END', isRevealed: true, markedAt: null, steamUnlock: null},
        {id: 'SECRET', isRevealed: false},
      ],
    });
    expect(progressOf(gameId)).toEqual({achievedCount: 0, totalCount: 2});

    revealAchievement(dependencies(), gameId, theEnd.id, false);
    await expect(achievementsOf(gameId)).resolves.toMatchObject({
      achievements: [{isRevealed: false}, {isRevealed: false}],
    });
  });

  it('rejects an achievement the game does not have', () => {
    const gameId = addLocalGame('Celeste');

    expect(revealAchievement(dependencies(), gameId, 'NONE', true)).toEqual({
      ok: false,
      error: {code: 'unknownAchievement'},
    });
    expect(library.libraryChanged).not.toHaveBeenCalled();
  });
});

describe('markAchievement', () => {
  it('marks and unmarks without touching what Steam unlocked', async () => {
    const gameId = addSteamGame('100', 'Hollow Knight');
    savedBySteam.set('100', {
      achievements: [firstSteps, theEnd],
      unlocks: [{achievementId: firstSteps.id, unlockedAt}],
    });
    await syncAchievements();

    expect(markAchievement(dependencies(), gameId, firstSteps.id, true).ok).toBe(true);
    expect(markAchievement(dependencies(), gameId, theEnd.id, true).ok).toBe(true);
    await expect(achievementsOf(gameId)).resolves.toMatchObject({
      achievements: [
        {markedAt: start, steamUnlock: {unlockedAt}},
        {markedAt: start, steamUnlock: null},
      ],
    });
    expect(progressOf(gameId)).toEqual({achievedCount: 2, totalCount: 2});

    markAchievement(dependencies(), gameId, firstSteps.id, false);
    markAchievement(dependencies(), gameId, theEnd.id, false);

    expect(progressOf(gameId)).toEqual({achievedCount: 1, totalCount: 2});
  });

  it('rejects an achievement the game does not have', () => {
    const gameId = addLocalGame('Celeste');

    expect(markAchievement(dependencies(), gameId, 'NONE', true)).toEqual({
      ok: false,
      error: {code: 'unknownAchievement'},
    });
    expect(library.libraryChanged).not.toHaveBeenCalled();
  });
});
