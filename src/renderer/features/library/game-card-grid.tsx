import {GridList, GridListItem} from 'react-aria-components';
import type {GameSummary} from '../../../shared/model/game';
import {classNames} from '../../components/class-names';
import {Icon} from '../../components/icon';
import {IconButton} from '../../components/icon-button';
import {messages} from '../../messages';
import {animateLaunch} from '../games/animate-launch';
import {FavoriteButton} from '../games/favorite-button';
import {GameCover} from '../games/game-cover';
import {StoreIcon} from '../games/store-icon';
import styles from './game-card-grid.module.css';
import {useGameMovement} from './use-game-movement';

interface GameCardGridProperties {
  games: readonly GameSummary[];
  cardSize: 'large' | 'small';
  featuredGameId: number | undefined;
  onShowInHome: (game: GameSummary) => void;
  onPlay: (game: GameSummary) => void;
  onShowDetails: (game: GameSummary) => void;
  onAddCover: (game: GameSummary) => void;
}

export function GameCardGrid({
  games,
  cardSize,
  featuredGameId,
  onShowInHome,
  onPlay,
  onShowDetails,
  onAddCover,
}: GameCardGridProperties) {
  const gridReference = useGameMovement('grow');

  return (
    <GridList
      ref={gridReference}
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
          <GameCover
            gameName={game.name}
            coverUrl={game.coverUrl}
            detailsOrigin={game.id}
            className={styles.cover}
          />
          <span className={styles.badges}>
            {game.id === featuredGameId && (
              <span className={classNames(styles.badge, styles.featuredBadge)}>
                <Icon name="home" isFilled className={styles.badgeIcon} />
                <span className={styles.badgeText}>{messages.games.featuredInHome}</span>
              </span>
            )}
            <span className={classNames(styles.badge, styles.storeBadge)}>
              <StoreIcon store={game.store} className={styles.badgeIcon} />
              <span className={styles.badgeText}>{messages.stores[game.store]}</span>
            </span>
            {game.isFavorite && (
              <span className={classNames(styles.badge, styles.favoriteBadge)}>
                <Icon name="favorite" isFilled className={styles.badgeIcon} />
                <span className={styles.badgeText}>{messages.games.favorite}</span>
              </span>
            )}
          </span>
          <div className={styles.actions}>
            <IconButton
              variant="filled"
              iconName="play_arrow"
              aria-label={messages.games.playGame(game.name)}
              onPress={event => {
                animateLaunch(event.target);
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
            {game.coverUrl === null && (
              <IconButton
                variant="tonal"
                iconName="add_photo_alternate"
                aria-label={messages.gameImages.addCoverTo(game.name)}
                onPress={() => {
                  onAddCover(game);
                }}
              />
            )}
          </div>
          <FavoriteButton game={game} variant="tonal" className={styles.favoriteAction} />
        </GridListItem>
      )}
    </GridList>
  );
}
