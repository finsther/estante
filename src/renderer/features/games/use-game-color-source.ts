import {keepPreviousData, skipToken, useQuery} from '@tanstack/react-query';
import type {GameSummary} from '../../../shared/model/game';
import {gamesQuery} from '../../api/library-queries';
import {queryKeys} from '../../api/query-keys';
import {type ColorSource, defaultColorSource} from '../../theme/color-scheme';
import {seedColorOfImage} from '../../theme/image-seed-color';
import {useGameDetailsStore} from '../game-details/game-details-store';
import {useFeaturedGameStore} from './featured-game-store';
import {featuredGame, recentGames} from './recent-games';
import {useScreenColorStore} from './screen-color-store';

export function colorImageUrl({
  coverUrl,
  bannerUrl,
}: Pick<GameSummary, 'coverUrl' | 'bannerUrl'>): string | null {
  return coverUrl ?? bannerUrl;
}

// The interface wears the colors of the game open in Detalles, otherwise those of the game that leads
// the screen and else those of the game on Inicio.
export function useGameColorSource(): ColorSource {
  const games = useQuery(gamesQuery).data ?? [];
  const featuredGameId = useFeaturedGameStore(state => state.featuredGameId);
  const openGameId = useGameDetailsStore(state => state.openGameId);
  const screenImageUrl = useScreenColorStore(state => state.imageUrl);
  const openGame = games.find(game => game.id === openGameId);
  const homeGame = featuredGame(recentGames(games, featuredGameId), featuredGameId);
  const homeImageUrl = homeGame === undefined ? null : colorImageUrl(homeGame);
  const imageUrl =
    openGame !== undefined
      ? colorImageUrl(openGame)
      : screenImageUrl === undefined
        ? homeImageUrl
        : screenImageUrl;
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
