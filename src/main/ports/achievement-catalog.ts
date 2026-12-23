export interface ListedAchievement {
  // The name the game itself gives the achievement; it stays the same in every language.
  readonly id: string;
  readonly name: string;
  readonly description: string | null;
  readonly isHidden: boolean;
}

export interface AchievementRarity {
  readonly achievementId: string;
  readonly playerPercentage: number;
}

export interface AchievementCatalog {
  findAppId(gameName: string): Promise<string | undefined>;
  listAchievements(appId: string): Promise<ListedAchievement[]>;
  listRarities(appId: string): Promise<AchievementRarity[]>;
}
