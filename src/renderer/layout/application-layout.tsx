import {Outlet, useRouter} from '@tanstack/react-router';
import {RouterProvider} from 'react-aria-components';
import {useLibraryChanges} from '../api/use-library-events';
import {Snackbar} from '../components/snackbar';
import {useDynamicColorScheme} from '../theme/use-dynamic-color-scheme';
import styles from './application-layout.module.css';
import {NavigationRail} from './navigation-rail';

export function ApplicationLayout() {
  const router = useRouter();
  useLibraryChanges();
  useDynamicColorScheme();

  return (
    <RouterProvider
      navigate={(to, options) => {
        void router.navigate({...options, to});
      }}
      useHref={to => router.history.createHref(router.buildLocation({to}).href)}
    >
      <div className={styles.application}>
        <NavigationRail />
        <main className={styles.main}>
          <Outlet />
        </main>
        <Snackbar />
      </div>
    </RouterProvider>
  );
}
