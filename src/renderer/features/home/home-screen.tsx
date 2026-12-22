import {useQuery} from '@tanstack/react-query';
import {useLocation} from '@tanstack/react-router';
import {useEffect, useRef, type RefObject} from 'react';
import type {GameSummary} from '../../../shared/model/game';
import {gamesQuery} from '../../api/library-queries';
import {Button} from '../../components/button';
import {ExpressiveShape} from '../../components/expressive-shape';
import {Icon} from '../../components/icon';
import {messages} from '../../messages';
import {useGameDetailsStore} from '../game-details/game-details-store';
import {useFeaturedGameStore} from '../games/featured-game-store';
import {MetadataSourceLink} from '../games/metadata-source-link';
import {featuredGame, recentGames} from '../games/recent-games';
import {useAddGameExecutable} from '../games/use-add-game-executable';
import {useIsGameRunning} from '../games/use-is-game-running';
import {useLaunchGame} from '../games/use-launch-game';
import {useAddLibraryFolder} from '../library-folders/use-add-library-folder';
import {GreetingClock} from './greeting-clock';
import {HeroActionButton} from './hero-action-button';
import {HomeSearch} from './home-search';
import styles from './home-screen.module.css';
import {RecentGamesShelf} from './recent-games-shelf';
import {useCurrentTime} from '../../components/use-current-time';

function Welcome() {
  const addFolder = useAddLibraryFolder();
  const addExecutable = useAddGameExecutable();

  return (
    <div className={styles.welcome}>
      <section className={styles.hero} aria-labelledby="welcome-title">
        <p className={styles.kicker}>{messages.home.welcomeKicker}</p>
        <h1 id="welcome-title" className={styles.title}>
          {messages.home.welcomeTitle}
        </h1>
        <p className={styles.description}>{messages.home.welcomeDescription}</p>
        <div className={styles.actions}>
          <HeroActionButton
            iconName="create_new_folder"
            onPress={() => {
              addFolder.mutate();
            }}
          >
            {messages.home.addGameFolder}
          </HeroActionButton>
          <Button
            variant="glassy"
            iconName="add"
            onPress={() => {
              addExecutable.mutate();
            }}
          >
            {messages.games.addExecutable}
          </Button>
        </div>
      </section>
      <section className={styles.howItWorks} aria-labelledby="how-it-works-heading">
        <h2 id="how-it-works-heading" className={styles.howItWorksHeading}>
          {messages.home.howItWorksHeading}
        </h2>
        <ol className={styles.steps}>
          {messages.home.steps.map((step, index) => (
            <li key={step.title} className={styles.step}>
              <span className={styles.stepIcon}>
                <ExpressiveShape shape="nineSidedCookie" className={styles.stepIconShape} />
                <Icon name={step.iconName} />
              </span>
              <span className={styles.stepNumber}>{messages.home.stepNumber(index + 1)}</span>
              <strong className={styles.stepTitle}>{step.title}</strong>
              <p className={styles.stepDescription}>{step.description}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

interface FeaturedGameHeroProperties {
  game: GameSummary;
  now: Date;
  onPlay: (game: GameSummary) => void;
  playButtonReference: RefObject<HTMLButtonElement | null>;
}

function lastPlayedText(game: GameSummary, isRunning: boolean, now: Date): string {
  if (isRunning) {
    return messages.home.playingNow;
  }
  return game.playtime.sessionCount === 0
    ? messages.home.notPlayedYet(game.addedAt, now)
    : messages.home.lastPlayed(game.playtime, now);
}

function FeaturedGameHero({game, now, onPlay, playButtonReference}: FeaturedGameHeroProperties) {
  const openGameDetails = useGameDetailsStore(state => state.openGameDetails);
  const isRunning = useIsGameRunning(game.id);
  const {metadata} = game;
  const kicker = metadata === null ? '' : messages.gameMetadata.kicker(metadata);

  return (
    <section key={game.id} className={styles.hero} aria-labelledby="featured-game-title">
      {metadata !== null && (
        <div className={styles.kickerRow}>
          {kicker !== '' && <p className={styles.kicker}>{kicker}</p>}
          <MetadataSourceLink game={game} />
        </div>
      )}
      <h1 id="featured-game-title" className={styles.title} title={game.name}>
        {game.name}
      </h1>
      <p className={styles.lastPlayed}>
        <Icon name={isRunning ? 'sports_esports' : 'history'} className={styles.lastPlayedIcon} />
        {lastPlayedText(game, isRunning, now)}
      </p>
      {metadata !== null && metadata.description !== null && (
        <p className={styles.gameDescription}>{metadata.description}</p>
      )}
      <div className={styles.actions}>
        <HeroActionButton
          ref={playButtonReference}
          iconName={isRunning ? 'sports_esports' : 'play_arrow'}
          onPress={() => {
            onPlay(game);
          }}
        >
          {isRunning ? messages.games.playing : messages.games.play}
        </HeroActionButton>
        <Button
          variant="glassy"
          iconName="info"
          onPress={() => {
            openGameDetails(game.id);
          }}
        >
          {messages.games.details}
        </Button>
      </div>
    </section>
  );
}

// Drawn outside the animated screen: a transformed ancestor would pin it to that ancestor, not the window.
function FeaturedGameBanner({games}: {games: readonly GameSummary[]}) {
  const featuredGameId = useFeaturedGameStore(state => state.featuredGameId);
  const shownGame = featuredGame(recentGames(games, featuredGameId), featuredGameId);
  if (shownGame === undefined) {
    return null;
  }
  const {bannerUrl, coverUrl} = shownGame;
  if (bannerUrl !== null) {
    return (
      <div key={bannerUrl} className={styles.banner} aria-hidden="true">
        <img className={styles.bannerImage} src={bannerUrl} alt="" draggable={false} />
      </div>
    );
  }
  if (coverUrl !== null) {
    return (
      <div key={coverUrl} className={styles.banner} aria-hidden="true">
        <img className={styles.blurredCover} src={coverUrl} alt="" draggable={false} />
      </div>
    );
  }
  return null;
}

interface GameShowcaseProperties {
  games: readonly GameSummary[];
  now: Date;
  playButtonReference: RefObject<HTMLButtonElement | null>;
}

function GameShowcase({games, now, playButtonReference}: GameShowcaseProperties) {
  const {featuredGameId, featureGame} = useFeaturedGameStore();
  const launchGame = useLaunchGame();
  const recent = recentGames(games, featuredGameId);
  const shownGame = featuredGame(recent, featuredGameId);
  const shouldFocusPlayButton = useLocation({
    select: location => location.state.shouldFocusPlayButton === true,
  });

  // A game opened from Biblioteca is one key press away from playing.
  useEffect(() => {
    if (shouldFocusPlayButton) {
      playButtonReference.current?.focus();
    }
  }, [shouldFocusPlayButton, playButtonReference]);

  if (shownGame === undefined) {
    return null;
  }
  return (
    <>
      <FeaturedGameHero
        game={shownGame}
        now={now}
        onPlay={launchGame.mutate}
        playButtonReference={playButtonReference}
      />
      <RecentGamesShelf
        recentGames={recent}
        libraryGameCount={games.length}
        featuredGameId={shownGame.id}
        onFeatureGame={game => {
          featureGame(game.id);
        }}
        onPlay={launchGame.mutate}
      />
    </>
  );
}

export function HomeScreen() {
  const games = useQuery(gamesQuery);
  const now = useCurrentTime();
  const playButtonReference = useRef<HTMLButtonElement>(null);
  const hasGames = games.data !== undefined && games.data.length > 0;

  return (
    <>
      <div className={styles.backdrop} aria-hidden="true" />
      {hasGames && <FeaturedGameBanner games={games.data} />}
      {games.data !== undefined && (
        <div className={styles.home}>
          <header className={styles.topBar}>
            {hasGames && (
              <HomeSearch
                games={games.data}
                onGameOpened={() => {
                  // The chosen game's hero is drawn after this press; its play button takes focus
                  // before the closed search would hand it back to the bar.
                  requestAnimationFrame(() => {
                    playButtonReference.current?.focus();
                  });
                }}
              />
            )}
            <GreetingClock now={now} />
          </header>
          {hasGames ? (
            <GameShowcase games={games.data} now={now} playButtonReference={playButtonReference} />
          ) : (
            <Welcome />
          )}
        </div>
      )}
    </>
  );
}
