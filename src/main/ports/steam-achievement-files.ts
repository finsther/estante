import type {ListedAchievement} from './achievement-catalog';

export interface SteamUnlock {
  readonly achievementId: string;
  readonly unlockedAt: Date | null;
}

export interface SteamGameAchievements {
  readonly achievements: readonly ListedAchievement[];
  readonly unlocks: readonly SteamUnlock[];
}

export interface SteamAchievementFiles {
  // Undefined when Steam has not saved the game's achievements on this computer.
  read(appId: string): Promise<SteamGameAchievements | undefined>;
}
