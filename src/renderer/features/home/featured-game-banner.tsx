import type {GameSummary} from '../../../shared/model/game';
import {useFeaturedGameStore} from '../games/featured-game-store';
import {featuredGame, recentGames} from '../games/recent-games';
import styles from './featured-game-banner.module.css';
import {useBannerLayers, type BannerImage} from './use-banner-layers';

function bannerImageOf(game: GameSummary | undefined): BannerImage | undefined {
  if (game === undefined) {
    return undefined;
  }
  if (game.bannerUrl !== null) {
    return {url: game.bannerUrl, kind: 'banner'};
  }
  return game.coverUrl === null ? undefined : {url: game.coverUrl, kind: 'cover'};
}

// Drawn outside the animated screen: a transformed ancestor would pin it to that ancestor, not the window.
export function FeaturedGameBanner({games}: {games: readonly GameSummary[]}) {
  const featuredGameId = useFeaturedGameStore(state => state.featuredGameId);
  const shownGame = featuredGame(recentGames(games, featuredGameId), featuredGameId);
  const {layers, show, removeFaded} = useBannerLayers(bannerImageOf(shownGame));

  return (
    <div className={styles.banner} aria-hidden="true">
      {layers.map(({image, state}) => (
        <div
          key={image.url}
          className={styles.layer}
          data-shown={state === 'shown' || undefined}
          onTransitionEnd={() => {
            removeFaded(image.url);
          }}
        >
          <img
            className={image.kind === 'banner' ? styles.bannerImage : styles.blurredCover}
            src={image.url}
            alt=""
            draggable={false}
            onLoad={() => {
              show(image.url);
            }}
            // The banner of another game must not stay behind this one.
            onError={() => {
              show(image.url);
            }}
          />
        </div>
      ))}
    </div>
  );
}
