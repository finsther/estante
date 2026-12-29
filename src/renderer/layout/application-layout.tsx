import {Outlet, useRouter} from '@tanstack/react-router';
import {useRef, type KeyboardEvent} from 'react';
import {RouterProvider} from 'react-aria-components';
import {useApplicationUpdateChanges} from '../api/application-update';
import {useLibraryChanges, useRunningGamesChanges} from '../api/use-library-events';
import {Snackbar} from '../components/snackbar';
import {GameDetailsDialog} from '../features/game-details/game-details-dialog';
import {useGameColorSource} from '../features/games/use-game-color-source';
import {useGamepadNavigation} from '../gamepad/use-gamepad-navigation';
import {OnScreenKeyboard} from '../on-screen-keyboard/on-screen-keyboard';
import {useDynamicColorScheme} from '../theme/use-dynamic-color-scheme';
import styles from './application-layout.module.css';
import {NavigationRail} from './navigation-rail';
import {nextInSectionTabOrder} from './section-tab-order';

export function ApplicationLayout() {
  const router = useRouter();
  useLibraryChanges();
  useRunningGamesChanges();
  useApplicationUpdateChanges();
  useDynamicColorScheme(useGameColorSource());
  useGamepadNavigation(() => {
    if (router.state.location.pathname !== '/') {
      void router.navigate({to: '/', state: {shouldFocusPlayButton: true}});
    }
  });
  const applicationReference = useRef<HTMLDivElement>(null);
  const navigationRailReference = useRef<HTMLElement>(null);

  function moveFocusInSectionOrder(event: KeyboardEvent<HTMLDivElement>): void {
    const application = applicationReference.current;
    const navigationRail = navigationRailReference.current;
    if (
      event.key !== 'Tab' ||
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      application === null ||
      navigationRail === null ||
      !(event.target instanceof Element)
    ) {
      return;
    }
    const nextElement = nextInSectionTabOrder(
      application,
      navigationRail,
      event.target,
      event.shiftKey,
    );
    if (nextElement !== undefined) {
      event.preventDefault();
      nextElement.focus();
    }
  }

  return (
    <RouterProvider
      navigate={(to, options) => {
        void router.navigate({...options, to});
      }}
      useHref={to => router.history.createHref(router.buildLocation({to}).href)}
    >
      <div
        ref={applicationReference}
        className={styles.application}
        onKeyDown={moveFocusInSectionOrder}
      >
        <NavigationRail ref={navigationRailReference} />
        <main className={styles.main}>
          <Outlet />
        </main>
        <GameDetailsDialog />
        <Snackbar />
        <OnScreenKeyboard />
      </div>
    </RouterProvider>
  );
}
