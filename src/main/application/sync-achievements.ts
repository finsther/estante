import {isDeepStrictEqual} from 'node:util';
import {isSameGameName} from '../domain/is-same-game-name';
import type {AchievementCatalog, ListedAchievement} from '../ports/achievement-catalog';
import type {AchievementRepository, AchievementSearch} from '../ports/achievement-repository';
import type {Clock} from '../ports/clock';
import type {GameRepository} from '../ports/game-repository';
import type {LibraryEvents} from '../ports/library-events';
import type {SteamAchievementFiles} from '../ports/steam-achievement-files';
import {lookUpEachGame} from './look-up-each-game';
import {runOnePassAtATime} from './run-one-pass-at-a-time';

export interface SaveSteamAchievementsDependencies {
  readonly achievements: AchievementRepository;
  readonly steamAchievementFiles: SteamAchievementFiles;
  readonly clock: Clock;
}

export interface SyncAchievementsDependencies extends SaveSteamAchievementsDependencies {
  readonly games: Pick<GameRepository, 'list' | 'findLaunchDetails'>;
  readonly catalog: AchievementCatalog;
  readonly events: Pick<LibraryEvents, 'libraryChanged'>;
}

export interface SteamGame {
  readonly id: number;
  readonly name: string;
  readonly steamAppId: string;
}

interface AwaitingGame {
  readonly id: number;
  readonly name: string;
  readonly steamAppId: string | undefined;
}

// Games gain achievements with their updates, and Steam gains games.
const LOOKUP_INTERVAL_IN_MILLISECONDS = 7 * 24 * 60 * 60 * 1000;

function toListed({id, name, description, isHidden}: ListedAchievement): ListedAchievement {
  return {id, name, description, isHidden};
}

export type SteamFilesOutcome = 'notInFiles' | 'unchanged' | 'changed';

// Steam's own files tell the list and the real unlocks, with no network.
export async function saveSteamAchievements(
  {achievements, steamAchievementFiles, clock}: SaveSteamAchievementsDependencies,
  {id, name, steamAppId}: SteamGame,
): Promise<SteamFilesOutcome> {
  const saved = await steamAchievementFiles.read(steamAppId);
  if (saved === undefined) {
    return 'notInFiles';
  }
  const isListKnown =
    achievements.findSearch(id)?.steamAppId === steamAppId &&
    isDeepStrictEqual(achievements.list(id).map(toListed), saved.achievements);
  if (!isListKnown) {
    achievements.saveList(
      id,
      {steamAppId, searchedName: name, searchedAt: clock()},
      saved.achievements,
    );
  }
  const hasNewUnlocks = achievements.saveSteamUnlocks(id, saved.unlocks);
  return isListKnown && !hasNewUnlocks ? 'unchanged' : 'changed';
}

function isSameName(searchedName: string, gameName: string): boolean {
  return searchedName === gameName || isSameGameName(searchedName, gameName);
}

function isIntervalOver(lastLookup: Date | null, now: Date): boolean {
  return (
    lastLookup === null || now.getTime() - lastLookup.getTime() >= LOOKUP_INTERVAL_IN_MILLISECONDS
  );
}

function isLookupDue(
  {name, steamAppId}: AwaitingGame,
  search: AchievementSearch | undefined,
  now: Date,
): boolean {
  if (search === undefined || isIntervalOver(search.searchedAt, now)) {
    return true;
  }
  if (steamAppId !== undefined) {
    return search.steamAppId !== steamAppId;
  }
  // Another spelling may find what the last one did not, but a list that was found stays with the same game.
  return search.steamAppId === null
    ? search.searchedName !== name
    : !isSameName(search.searchedName, name);
}

async function lookUpAchievements(
  {achievements, catalog, clock}: SyncAchievementsDependencies,
  {id, name, steamAppId}: AwaitingGame,
  search: AchievementSearch | undefined,
): Promise<void> {
  const knownAppId =
    search !== undefined && isSameName(search.searchedName, name) ? search.steamAppId : null;
  const appId = steamAppId ?? knownAppId ?? (await catalog.findAppId(name));
  if (appId === undefined) {
    achievements.saveNoList(id, name, clock());
    return;
  }
  const listedAchievements = await catalog.listAchievements(appId);
  // An empty answer about a game known to have achievements must not take the user's marks with it.
  const isAnswerTrusted = listedAchievements.length > 0 || search?.steamAppId !== appId;
  achievements.saveList(
    id,
    {steamAppId: appId, searchedName: name, searchedAt: clock()},
    isAnswerTrusted ? listedAchievements : achievements.list(id),
  );
}

async function checkRarities(
  {achievements, catalog, events, clock}: SyncAchievementsDependencies,
  gameId: number,
): Promise<void> {
  const check = achievements.findRarityCheck(gameId);
  if (check === undefined || !isIntervalOver(check.checkedAt, clock())) {
    return;
  }
  const rarities = await catalog.listRarities(check.steamAppId);
  if (achievements.saveRarities(gameId, rarities, clock())) {
    events.libraryChanged();
  }
}

export type SyncAchievements = () => Promise<void>;

export function createSyncAchievements(
  dependencies: SyncAchievementsDependencies,
): SyncAchievements {
  return runOnePassAtATime(() => syncAchievements(dependencies));
}

// What Steam's files know goes first, because it needs no network.
async function syncAchievements(dependencies: SyncAchievementsDependencies): Promise<void> {
  const {achievements, games, events, clock} = dependencies;
  const libraryGames = games.list();
  const awaitingGames: AwaitingGame[] = [];
  // The user may call a game anything, so only its original name says which game it is.
  for (const {
    id,
    originalInformation: {name},
  } of libraryGames) {
    const launchDetails = games.findLaunchDetails(id);
    const steamAppId = launchDetails?.store === 'steam' ? launchDetails.storeGameId : undefined;
    const outcome =
      steamAppId === undefined
        ? 'notInFiles'
        : await saveSteamAchievements(dependencies, {id, name, steamAppId});
    if (outcome === 'notInFiles') {
      awaitingGames.push({id, name, steamAppId});
    } else if (outcome === 'changed') {
      events.libraryChanged();
    }
  }
  const lookups = lookUpEachGame(awaitingGames, async game => {
    const search = achievements.findSearch(game.id);
    if (isLookupDue(game, search, clock())) {
      await lookUpAchievements(dependencies, game, search);
      events.libraryChanged();
    }
  });
  // The rarities wait for the new lists, but not for the ones that failed.
  await Promise.allSettled([lookups]);
  await lookUpEachGame(libraryGames, ({id}) => checkRarities(dependencies, id));
  await lookups;
}
