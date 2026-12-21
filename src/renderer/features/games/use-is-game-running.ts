import {useQuery} from '@tanstack/react-query';
import {runningGamesQuery} from '../../api/library-queries';

export function useIsGameRunning(gameId: number): boolean {
  const {data: isRunning} = useQuery({
    ...runningGamesQuery,
    select: runningGameIds => runningGameIds.includes(gameId),
  });
  return isRunning ?? false;
}
