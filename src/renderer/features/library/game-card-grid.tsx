import {GridList, GridListItem} from 'react-aria-components';
import type {GameSummary} from '../../../shared/model/game';
import {Icon} from '../../components/icon';
import {IconButton} from '../../components/icon-button';
import {messages} from '../../messages';
import {GameCover} from '../games/game-cover';
import styles from './game-card-grid.module.css';

interface GameCardGridProperties {
  games: readonly GameSummary[];
  cardSize: 'large' | 'small';
  featuredGameId: number | undefined;
  onShowInHome: (game: GameSummary) => void;
  onPlay: (game: GameSummary) => void;
  onShowDetails: (game: GameSummary) => void;
}

export function GameCardGrid({
  games,
  cardSize,
  featuredGameId,
  onShowInHome,
  onPlay,
  onShowDetails,
}: GameCardGridProperties) {
  return (
    <GridList
      className={styles.grid}
      data-card-size={cardSize}
      aria-label={messages.library.games}
      layout="grid"
      keyboardNavigationBehavior="tab"
      items={games}
      onAction={gameId => {
        const chosenGame = games.find(game => game.id === gameId);
        if (chosenGame !== undefined) {
          onShowInHome(chosenGame);
        }
      }}
    >
      {game => (
        <GridListItem
          className={styles.card}
          textValue={messages.library.showInHome(game.name)}
          data-featured={game.id === featuredGameId || undefined}
        >
          <GameCover gameName={game.name} className={styles.cover} />
          {game.id === featuredGameId && (
            <span className={styles.featuredBadge}>
              <Icon name="home" isFilled className={styles.featuredBadgeIcon} />
              <span className={styles.featuredBadgeText}>{messages.games.featuredInHome}</span>
            </span>
          )}
          <div className={styles.actions}>
            <IconButton
              variant="filled"
              iconName="play_arrow"
              aria-label={messages.games.playGame(game.name)}
              onPress={() => {
                onPlay(game);
              }}
            />
            <IconButton
              variant="tonal"
              iconName="info"
              aria-label={messages.games.detailsOf(game.name)}
              onPress={() => {
                onShowDetails(game);
              }}
            />
          </div>
        </GridListItem>
      )}
    </GridList>
  );
}
