import {useMutation} from '@tanstack/react-query';

interface AchievementMark {
  readonly gameId: number;
  readonly achievementId: string;
  readonly isMarked: boolean;
}

export function useMarkAchievement() {
  return useMutation({
    mutationFn: (mark: AchievementMark) => window.estante.markAchievement(mark),
  });
}
