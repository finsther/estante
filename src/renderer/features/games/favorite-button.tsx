import {useMutation} from '@tanstack/react-query';
import {TooltipTrigger} from 'react-aria-components';
import type {GameSummary} from '../../../shared/model/game';
import {IconToggleButton} from '../../components/icon-toggle-button';
import {PlainTooltip} from '../../components/plain-tooltip';
import {messages} from '../../messages';

interface FavoriteButtonProperties {
  game: GameSummary;
  variant: 'standard' | 'tonal';
  className?: string | undefined;
}

export function FavoriteButton({game, variant, className}: FavoriteButtonProperties) {
  const setFavorite = useMutation({
    mutationFn: (isFavorite: boolean) =>
      window.estante.setFavoriteGame({gameId: game.id, isFavorite}),
  });

  return (
    <TooltipTrigger delay={500}>
      <IconToggleButton
        variant={variant}
        iconName="favorite"
        aria-label={messages.games.favoriteOf(game.name)}
        isSelected={game.isFavorite}
        onChange={isFavorite => {
          setFavorite.mutate(isFavorite);
        }}
        className={className}
      />
      <PlainTooltip placement="bottom">
        {game.isFavorite ? messages.games.removeFromFavorites : messages.games.addToFavorites}
      </PlainTooltip>
    </TooltipTrigger>
  );
}
