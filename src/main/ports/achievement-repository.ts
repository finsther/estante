import type {Achievement} from '../../shared/model/achievement';
import type {ListedAchievement} from './achievement-catalog';
import type {SteamUnlock} from './steam-achievement-files';

export interface AchievementSearch {
  // Null when Steam has no game with that name.
  readonly steamAppId: string | null;
  readonly searchedName: string;
  readonly searchedAt: Date;
}

export interface FoundAchievementSearch extends AchievementSearch {
  readonly steamAppId: string;
}

export interface AchievementRepository {
  findSearch(gameId: number): AchievementSearch | undefined;
  list(gameId: number): Achievement[];
  // Marks and unlocks survive a new version of the list, but not a list that belongs to another Steam game.
  saveList(
    gameId: number,
    search: FoundAchievementSearch,
    achievements: readonly ListedAchievement[],
  ): void;
  saveNoList(gameId: number, searchedName: string, searchedAt: Date): void;
  // Returns whether any of them was not saved yet.
  saveSteamUnlocks(gameId: number, unlocks: readonly SteamUnlock[]): boolean;
  setMarkedAt(gameId: number, achievementId: string, markedAt: Date | null): boolean;
}
