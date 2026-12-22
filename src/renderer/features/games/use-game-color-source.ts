import {keepPreviousData, skipToken, useQuery} from '@tanstack/react-query';
import {gamesQuery} from '../../api/library-queries';
import {queryKeys} from '../../api/query-keys';
import {type ColorSource, defaultColorSource} from '../../theme/color-scheme';
import {seedColorOfImage} from '../../theme/image-seed-color';
import {useGameDetailsStore} from '../game-details/game-details-store';
import {useFeaturedGameStore} from './featured-game-store';
import {featuredGame, recentGames} from './recent-games';

// The interface wears the colors of the game open in Detalles, otherwise those of the game on Inicio,
// taken from the cover the user chose or else from the banner.
export function useGameColorSource(): ColorSource {
  const games = useQuery(gamesQuery).data ?? [];
  const featuredGameId = useFeaturedGameStore(state => state.featuredGameId);
  const openGameId = useGameDetailsStore(state => state.openGameId);
  const shownGame =
    games.find(game => game.id === openGameId) ??
    featuredGame(recentGames(games, featuredGameId), featuredGameId);
  const imageUrl = shownGame?.coverUrl ?? shownGame?.bannerUrl ?? null;
  const seedColor = useQuery({
    queryKey: queryKeys.imageSeedColor(imageUrl),
    queryFn: imageUrl === null ? skipToken : () => seedColorOfImage(imageUrl),
    staleTime: Infinity,
    retry: false,
    // The previous game's colors stay until the next ones are ready, instead of flashing the default.
    placeholderData: keepPreviousData,
  });

  if (imageUrl === null || seedColor.data === undefined) {
    return defaultColorSource;
  }
  return {kind: 'gameImage', seedColor: seedColor.data};
}
