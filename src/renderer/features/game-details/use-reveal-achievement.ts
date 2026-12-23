import {useMutation} from '@tanstack/react-query';

interface AchievementReveal {
  readonly gameId: number;
  readonly achievementId: string;
  readonly isRevealed: boolean;
}

export function useRevealAchievement() {
  return useMutation({
    mutationFn: (reveal: AchievementReveal) => window.estante.revealAchievement(reveal),
  });
}
