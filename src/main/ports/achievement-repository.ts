import type {Achievement} from '../../shared/model/achievement';
import type {AchievementRarity, ListedAchievement} from './achievement-catalog';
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

export interface AchievementRarityCheck {
  readonly steamAppId: string;
  // Null when the list is newer than what is known about its rarities.
  readonly checkedAt: Date | null;
}

export interface AchievementRepository {
  findSearch(gameId: number): AchievementSearch | undefined;
  // Undefined for a game without a list.
  findRarityCheck(gameId: number): AchievementRarityCheck | undefined;
  list(gameId: number): Achievement[];
  // Marks, reveals and unlocks survive a new version of the list, but not a list that belongs to another Steam game.
  saveList(
    gameId: number,
    search: FoundAchievementSearch,
    achievements: readonly ListedAchievement[],
  ): void;
  saveNoList(gameId: number, searchedName: string, searchedAt: Date): void;
  // Returns whether any of them was not saved yet.
  saveSteamUnlocks(gameId: number, unlocks: readonly SteamUnlock[]): boolean;
  // Returns whether any of them changed.
  saveRarities(gameId: number, rarities: readonly AchievementRarity[], checkedAt: Date): boolean;
  setRevealed(gameId: number, achievementId: string, isRevealed: boolean): boolean;
  setMarkedAt(gameId: number, achievementId: string, markedAt: Date | null): boolean;
}
