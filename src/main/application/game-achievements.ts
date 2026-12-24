import type {AchievementList} from '../../shared/model/achievement';
import {failure, success, type Result} from '../../shared/result';
import type {AchievementRepository} from '../ports/achievement-repository';
import type {Clock} from '../ports/clock';
import type {GameRepository} from '../ports/game-repository';
import type {LibraryEvents} from '../ports/library-events';
import {saveSteamAchievements, type SaveSteamAchievementsDependencies} from './sync-achievements';

export interface ListGameAchievementsDependencies extends SaveSteamAchievementsDependencies {
  readonly games: Pick<GameRepository, 'list' | 'findLaunchDetails'>;
  readonly events: Pick<LibraryEvents, 'libraryChanged'>;
}

function achievementListOf(achievements: AchievementRepository, gameId: number): AchievementList {
  const search = achievements.findSearch(gameId);
  if (search === undefined) {
    return {status: 'pending', achievements: []};
  }
  return search.steamAppId === null
    ? {status: 'notFound', achievements: []}
    : {status: 'found', achievements: achievements.list(gameId)};
}

// Steam's files are read again each time, so what was just unlocked shows as soon as it is looked at.
export async function listGameAchievements(
  dependencies: ListGameAchievementsDependencies,
  gameId: number,
): Promise<AchievementList> {
  const {achievements, games, events} = dependencies;
  const launchDetails = games.findLaunchDetails(gameId);
  const game = games.list().find(candidate => candidate.id === gameId);
  if (launchDetails?.store === 'steam' && game !== undefined) {
    const outcome = await saveSteamAchievements(dependencies, {
      id: gameId,
      name: game.originalInformation.name,
      steamAppId: launchDetails.storeGameId,
    });
    if (outcome === 'changed') {
      events.libraryChanged();
    }
  }
  return achievementListOf(achievements, gameId);
}

export interface RevealAchievementDependencies {
  readonly achievements: AchievementRepository;
  readonly events: Pick<LibraryEvents, 'libraryChanged'>;
}

export function revealAchievement(
  {achievements, events}: RevealAchievementDependencies,
  gameId: number,
  achievementId: string,
  isRevealed: boolean,
): Result<undefined, 'unknownAchievement'> {
  if (!achievements.setRevealed(gameId, achievementId, isRevealed)) {
    return failure('unknownAchievement');
  }
  events.libraryChanged();
  return success(undefined);
}

export interface MarkAchievementDependencies {
  readonly achievements: AchievementRepository;
  readonly events: Pick<LibraryEvents, 'libraryChanged'>;
  readonly clock: Clock;
}

export function markAchievement(
  {achievements, events, clock}: MarkAchievementDependencies,
  gameId: number,
  achievementId: string,
  isMarked: boolean,
): Result<undefined, 'unknownAchievement'> {
  if (!achievements.setMarkedAt(gameId, achievementId, isMarked ? clock() : null)) {
    return failure('unknownAchievement');
  }
  events.libraryChanged();
  return success(undefined);
}
