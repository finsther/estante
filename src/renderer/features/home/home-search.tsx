import {useEffect, useRef, useState, type CSSProperties} from 'react';
import {
  Button as AriaButton,
  Dialog,
  DialogTrigger,
  Modal,
  ModalOverlay,
} from 'react-aria-components';
import type {GameSummary} from '../../../shared/model/game';
import {Icon} from '../../components/icon';
import {messages} from '../../messages';
import {useGameDetailsStore} from '../game-details/game-details-store';
import {useFeaturedGameStore} from '../games/featured-game-store';
import {useLaunchGame} from '../games/use-launch-game';
import {GameSearchPanel} from './game-search-panel';
import styles from './home-search.module.css';

const PANEL_MINIMUM_WIDTH = 640;
const PANEL_MAXIMUM_WIDTH = 720;
const PANEL_ABOVE_BAR = 8;
const WINDOW_MARGIN = 24;

interface PanelPlacement {
  left: number;
  top: number;
  width: number;
  maxHeight: number;
  barWidth: number;
}

// The panel opens over the bar it came from, so it starts where the bar is and grows from there.
function placementOver(bar: HTMLElement): PanelPlacement {
  const bounds = bar.getBoundingClientRect();
  const top = bounds.top - PANEL_ABOVE_BAR;
  return {
    left: bounds.left,
    top,
    width: Math.min(
      Math.max(bounds.width, PANEL_MINIMUM_WIDTH),
      PANEL_MAXIMUM_WIDTH,
      window.innerWidth - bounds.left - WINDOW_MARGIN,
    ),
    maxHeight: window.innerHeight - top - WINDOW_MARGIN,
    barWidth: bounds.width,
  };
}

function panelStyle({left, top, width, maxHeight, barWidth}: PanelPlacement): CSSProperties {
  return {
    left,
    top,
    width,
    maxHeight,
    '--search-bar-width': `${String(barWidth)}px`,
  } as CSSProperties;
}

// "/" is typed, not a shortcut, while a field has focus or another layer is open.
function isTypingOrInAnotherLayer(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      target.closest('input, textarea, select, [role="dialog"], [role="menu"]') !== null)
  );
}

interface HomeSearchProperties {
  games: readonly GameSummary[];
  onGameOpened: () => void;
}

export function HomeSearch({games, onGameOpened}: HomeSearchProperties) {
  const [placement, setPlacement] = useState<PanelPlacement>();
  const barReference = useRef<HTMLButtonElement>(null);
  const featureGame = useFeaturedGameStore(state => state.featureGame);
  const openGameDetails = useGameDetailsStore(state => state.openGameDetails);
  const launchGame = useLaunchGame();
  const isOpen = placement !== undefined;

  function open() {
    if (barReference.current !== null) {
      setPlacement(placementOver(barReference.current));
    }
  }

  function close() {
    setPlacement(undefined);
  }

  useEffect(() => {
    function openOnSlash(event: KeyboardEvent) {
      if (
        event.key !== '/' ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        isTypingOrInAnotherLayer(event.target) ||
        barReference.current === null
      ) {
        return;
      }
      event.preventDefault();
      setPlacement(placementOver(barReference.current));
    }
    window.addEventListener('keydown', openOnSlash);
    return () => {
      window.removeEventListener('keydown', openOnSlash);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }
    function followBar() {
      if (barReference.current !== null) {
        setPlacement(placementOver(barReference.current));
      }
    }
    window.addEventListener('resize', followBar);
    return () => {
      window.removeEventListener('resize', followBar);
    };
  }, [isOpen]);

  return (
    <DialogTrigger
      isOpen={isOpen}
      onOpenChange={shouldOpen => {
        if (shouldOpen) {
          open();
        } else {
          close();
        }
      }}
    >
      <AriaButton ref={barReference} className={styles.searchBar}>
        <Icon name="search" />
        <span className={styles.searchBarLabel}>{messages.homeSearch.open}</span>
        <kbd className={styles.key} aria-hidden="true">
          /
        </kbd>
      </AriaButton>
      <ModalOverlay isDismissable className={styles.overlay}>
        <Modal
          className={styles.panel}
          style={placement === undefined ? undefined : panelStyle(placement)}
        >
          <Dialog aria-label={messages.homeSearch.open} className={styles.dialog}>
            <GameSearchPanel
              games={games}
              onClose={close}
              onOpenGame={game => {
                close();
                featureGame(game.id);
                onGameOpened();
              }}
              onPlayGame={game => {
                close();
                featureGame(game.id);
                launchGame.mutate(game);
              }}
              onShowGameDetails={game => {
                close();
                featureGame(game.id);
                openGameDetails(game.id);
              }}
            />
          </Dialog>
        </Modal>
      </ModalOverlay>
    </DialogTrigger>
  );
}
