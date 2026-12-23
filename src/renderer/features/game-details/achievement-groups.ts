import type {Achievement} from '../../../shared/model/achievement';

export const achievementFilters = ['all', 'pending', 'achieved', 'hidden'] as const;
export type AchievementFilter = (typeof achievementFilters)[number];

const RARE_PLAYER_PERCENTAGE = 10;

export function isAchieved({markedAt, steamUnlock}: Achievement): boolean {
  return markedAt !== null || steamUnlock !== null;
}

// While concealed, nothing the page or a screen reader shows may tell what the achievement is.
export function isConcealed(achievement: Achievement): boolean {
  return achievement.isHidden && !achievement.isRevealed && !isAchieved(achievement);
}

export function isRare(achievement: Achievement): boolean {
  const {playerPercentage} = achievement;
  return (
    !isConcealed(achievement) &&
    playerPercentage !== null &&
    playerPercentage <= RARE_PLAYER_PERCENTAGE
  );
}

export function groupAchievements(
  achievements: readonly Achievement[],
): Record<AchievementFilter, readonly Achievement[]> {
  const achieved = achievements.filter(isAchieved);
  const notAchieved = achievements.filter(achievement => !isAchieved(achievement));
  const pending = notAchieved.filter(({isHidden}) => !isHidden);
  const hidden = notAchieved.filter(({isHidden}) => isHidden);
  return {all: [...achieved, ...pending, ...hidden], pending, achieved, hidden};
}
