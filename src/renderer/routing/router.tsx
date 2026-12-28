import {
  createHashHistory,
  createRootRoute,
  createRoute,
  createRouter,
  type NavigateOptions,
  type RouterHistory,
  type ToOptions,
} from '@tanstack/react-router';
import {HomeScreen} from '../features/home/home-screen';
import {LibraryScreen} from '../features/library/library-screen';
import {SettingsScreen} from '../features/settings/settings-screen';
import {StatisticsScreen} from '../features/statistics/statistics-screen';
import {ApplicationLayout} from '../layout/application-layout';

const rootRoute = createRootRoute({component: ApplicationLayout});

const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: HomeScreen,
});

const libraryRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/library',
  component: LibraryScreen,
});

const statisticsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/statistics',
  component: StatisticsScreen,
});

const settingsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/settings',
  component: SettingsScreen,
});

const routeTree = rootRoute.addChildren([homeRoute, libraryRoute, statisticsRoute, settingsRoute]);

// The packaged renderer loads from file://, where only the hash part of the URL can change.
export function createApplicationRouter(history: RouterHistory = createHashHistory()) {
  return createRouter({routeTree, history});
}

export type ApplicationRouter = ReturnType<typeof createApplicationRouter>;

declare module '@tanstack/react-router' {
  interface Register {
    router: ApplicationRouter;
  }

  interface HistoryState {
    shouldFocusPlayButton?: boolean;
  }
}

declare module 'react-aria-components' {
  interface RouterConfig {
    href: ToOptions['to'];
    routerOptions: Omit<NavigateOptions, keyof ToOptions>;
  }
}
