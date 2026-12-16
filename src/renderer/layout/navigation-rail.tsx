import {useMatchRoute, useNavigate} from '@tanstack/react-router';
import type {Ref} from 'react';
import {Button, Link, Tooltip, TooltipTrigger} from 'react-aria-components';
import {ExpressiveShape} from '../components/expressive-shape';
import {Icon} from '../components/icon';
import {useAddLibraryFolder} from '../features/library-folders/use-add-library-folder';
import {messages} from '../messages';
import styles from './navigation-rail.module.css';

const destinations = [
  {to: '/', iconName: 'home', label: messages.navigation.home},
  {to: '/library', iconName: 'video_library', label: messages.navigation.library},
  {to: '/settings', iconName: 'settings', label: messages.navigation.settings},
] as const;

export function NavigationRail({ref}: {ref: Ref<HTMLElement>}) {
  const matchRoute = useMatchRoute();
  const navigate = useNavigate();
  const addFolder = useAddLibraryFolder();
  const activeDestinationIndex = destinations.findIndex(
    destination => matchRoute({to: destination.to}) !== false,
  );

  function addGameFolder(): void {
    addFolder.mutate(undefined, {
      onSuccess: result => {
        if (result.ok) {
          void navigate({to: '/library'});
        } else if (result.error.code === 'folderAlreadyAdded') {
          void navigate({to: '/settings'});
        }
      },
    });
  }

  return (
    <nav ref={ref} className={styles.navigationRail} aria-label={messages.navigation.label}>
      <TooltipTrigger delay={500}>
        <Button
          className={styles.addButton}
          aria-label={messages.navigation.addGameFolder}
          onPress={addGameFolder}
        >
          <ExpressiveShape shape="pentagon" className={styles.addButtonShape} />
          <Icon name="add" />
        </Button>
        <Tooltip className={styles.tooltip} placement="end" offset={12}>
          {messages.navigation.addGameFolder}
        </Tooltip>
      </TooltipTrigger>
      <div className={styles.destinations}>
        {activeDestinationIndex >= 0 && (
          <span
            className={styles.activeIndicator}
            data-destination-index={activeDestinationIndex}
            aria-hidden="true"
          />
        )}
        {destinations.map((destination, index) => {
          const isActive = index === activeDestinationIndex;
          return (
            <Link
              key={destination.to}
              href={destination.to}
              className={styles.destination}
              aria-current={isActive ? 'page' : undefined}
            >
              <span className={styles.destinationIcon}>
                <Icon name={destination.iconName} isFilled={isActive} />
              </span>
              {destination.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
