import {useEffect, useState} from 'react';
import type {GameSummary} from '../../../shared/model/game';
import {prefersReducedMotion} from '../../components/prefers-reduced-motion';

// As long as the heart takes to empty.
const LEAVING_DURATION_IN_MILLISECONDS = 300;
const noGames: ReadonlySet<number> = new Set();

// Games just unmarked, which stay in the list of favorites until their heart has emptied.
export function useGamesLeavingFavorites(games: readonly GameSummary[]): ReadonlySet<number> {
  const [previousGames, setPreviousGames] = useState(games);
  const [leavingGameIds, setLeavingGameIds] = useState(noGames);

  if (games !== previousGames) {
    setPreviousGames(games);
    const previousFavoriteIds = new Set(
      previousGames.filter(game => game.isFavorite).map(game => game.id),
    );
    const unmarkedGameIds = games
      .filter(game => !game.isFavorite && previousFavoriteIds.has(game.id))
      .map(game => game.id);
    if (unmarkedGameIds.length > 0 && !prefersReducedMotion()) {
      setLeavingGameIds(new Set([...leavingGameIds, ...unmarkedGameIds]));
    }
  }

  useEffect(() => {
    if (leavingGameIds.size === 0) {
      return;
    }
    const timeout = setTimeout(() => {
      setLeavingGameIds(noGames);
    }, LEAVING_DURATION_IN_MILLISECONDS);
    return () => {
      clearTimeout(timeout);
    };
  }, [leavingGameIds]);

  return leavingGameIds;
}
