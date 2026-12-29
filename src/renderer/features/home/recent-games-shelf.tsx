import {useEffect, useRef, useState} from 'react';
import {Link, ListBox, ListBoxItem} from 'react-aria-components';
import type {GameSummary} from '../../../shared/model/game';
import {Icon} from '../../components/icon';
import {IconButton} from '../../components/icon-button';
import {prefersReducedMotion} from '../../components/prefers-reduced-motion';
import {messages} from '../../messages';
import {AchievementProgressBar} from '../games/achievement-progress-bar';
import {GameCover} from '../games/game-cover';
import styles from './recent-games-shelf.module.css';

const edgeTolerance = 4;

interface ScrollEdges {
  canScrollBackward: boolean;
  canScrollForward: boolean;
}

function scrollEdgesOf(shelf: HTMLElement): ScrollEdges {
  return {
    canScrollBackward: shelf.scrollLeft > edgeTolerance,
    canScrollForward: shelf.scrollLeft + shelf.clientWidth < shelf.scrollWidth - edgeTolerance,
  };
}

function useShelfScrolling() {
  const shelfReference = useRef<HTMLDivElement>(null);
  const [scrollEdges, setScrollEdges] = useState<ScrollEdges>({
    canScrollBackward: false,
    canScrollForward: false,
  });

  useEffect(() => {
    const shelf = shelfReference.current;
    if (shelf === null) {
      return;
    }
    function updateScrollEdges(): void {
      if (shelf !== null) {
        setScrollEdges(scrollEdgesOf(shelf));
      }
    }
    // The page does not scroll vertically, so the mouse wheel moves the shelf sideways.
    function scrollSideways(event: WheelEvent): void {
      if (shelf !== null && Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
        event.preventDefault();
        shelf.scrollBy({left: event.deltaY});
      }
    }
    const resizeObserver = new ResizeObserver(updateScrollEdges);
    resizeObserver.observe(shelf);
    shelf.addEventListener('scroll', updateScrollEdges, {passive: true});
    shelf.addEventListener('wheel', scrollSideways, {passive: false});
    return () => {
      resizeObserver.disconnect();
      shelf.removeEventListener('scroll', updateScrollEdges);
      shelf.removeEventListener('wheel', scrollSideways);
    };
  }, []);

  function scrollByPage(direction: 1 | -1): void {
    const shelf = shelfReference.current;
    shelf?.scrollBy({
      left: direction * shelf.clientWidth * 0.8,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
  }

  return {shelfReference, scrollEdges, scrollByPage};
}

interface RecentGamesShelfProperties {
  recentGames: readonly GameSummary[];
  libraryGameCount: number;
  featuredGameId: number;
  onFeatureGame: (game: GameSummary) => void;
  onPlay: (game: GameSummary) => void;
}

export function RecentGamesShelf({
  recentGames,
  libraryGameCount,
  featuredGameId,
  onFeatureGame,
  onPlay,
}: RecentGamesShelfProperties) {
  const {shelfReference, scrollEdges, scrollByPage} = useShelfScrolling();

  function gameWithId(gameId: unknown): GameSummary | undefined {
    return recentGames.find(game => game.id === gameId);
  }

  return (
    <section className={styles.recentGames} aria-labelledby="recent-games-heading">
      <h2 id="recent-games-heading" className={styles.heading}>
        {messages.home.recentGamesHeading}
      </h2>
      <div
        className={styles.shelfFrame}
        data-can-scroll-backward={scrollEdges.canScrollBackward || undefined}
        data-can-scroll-forward={scrollEdges.canScrollForward || undefined}
      >
        <div ref={shelfReference} className={styles.shelf}>
          <ListBox
            className={styles.covers}
            aria-label={messages.home.recentGamesLabel}
            aria-describedby="recent-games-help"
            orientation="horizontal"
            items={recentGames}
            selectionMode="single"
            selectionBehavior="replace"
            disallowEmptySelection
            selectedKeys={[featuredGameId]}
            onSelectionChange={selectedKeys => {
              const [selectedGameId] = selectedKeys === 'all' ? [] : [...selectedKeys];
              const selectedGame = gameWithId(selectedGameId);
              if (selectedGame !== undefined) {
                onFeatureGame(selectedGame);
              }
            }}
            onAction={gameId => {
              const chosenGame = gameWithId(gameId);
              if (chosenGame !== undefined) {
                onPlay(chosenGame);
              }
            }}
          >
            {game => (
              <ListBoxItem className={styles.coverItem} textValue={game.name}>
                <GameCover
                  gameName={game.name}
                  coverUrl={game.coverUrl}
                  detailsOrigin={game.id}
                  className={styles.cover}
                >
                  {game.achievementProgress !== null &&
                    game.achievementProgress.achievedCount > 0 && (
                      <AchievementProgressBar
                        progress={game.achievementProgress}
                        className={styles.progress}
                      />
                    )}
                </GameCover>
              </ListBoxItem>
            )}
          </ListBox>
          <Link className={styles.wholeLibraryLink} href="/library">
            <Icon name="video_library" className={styles.wholeLibraryIcon} />
            <strong className={styles.wholeLibraryTitle}>{messages.home.seeWholeLibrary}</strong>
            <small className={styles.wholeLibraryCount}>
              {messages.home.gameCount(libraryGameCount)}
            </small>
          </Link>
        </div>
        <IconButton
          variant="standard"
          iconName="chevron_left"
          className={styles.scrollBackward}
          aria-label={messages.home.scrollBackward}
          excludeFromTabOrder
          onPress={() => {
            scrollByPage(-1);
          }}
        />
        <IconButton
          variant="standard"
          iconName="chevron_right"
          className={styles.scrollForward}
          aria-label={messages.home.scrollForward}
          excludeFromTabOrder
          onPress={() => {
            scrollByPage(1);
          }}
        />
        <p id="recent-games-help" className={styles.visuallyHidden}>
          {messages.home.recentGamesHelp}
        </p>
      </div>
    </section>
  );
}
