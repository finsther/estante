import {useQuery} from '@tanstack/react-query';
import {useMatchRoute, useNavigate} from '@tanstack/react-router';
import type {Ref} from 'react';
import {Button, Link, MenuTrigger, Tooltip, TooltipTrigger} from 'react-aria-components';
import {applicationUpdateQuery} from '../api/application-update';
import {ActionMenu} from '../components/action-menu';
import {ExpressiveShape} from '../components/expressive-shape';
import {Icon} from '../components/icon';
import {useAddGameExecutable} from '../features/games/use-add-game-executable';
import {useAddLibraryFolder} from '../features/library-folders/use-add-library-folder';
import {messages} from '../messages';
import styles from './navigation-rail.module.css';

const destinations = [
  {to: '/', iconName: 'home', label: messages.navigation.home},
  {to: '/library', iconName: 'video_library', label: messages.navigation.library},
  {to: '/statistics', iconName: 'bar_chart', label: messages.navigation.statistics},
  {to: '/settings', iconName: 'settings', label: messages.navigation.settings},
] as const;

const addGameOptions = [
  {key: 'folder', label: messages.navigation.addGameFolder, iconName: 'create_new_folder'},
  {key: 'executable', label: messages.games.addExecutable, iconName: 'add'},
] as const;

export function NavigationRail({ref}: {ref: Ref<HTMLElement>}) {
  const matchRoute = useMatchRoute();
  const navigate = useNavigate();
  const addFolder = useAddLibraryFolder();
  const addExecutable = useAddGameExecutable();
  const {data: isUpdateReady = false} = useQuery({
    ...applicationUpdateQuery,
    select: update => update.status === 'ready',
  });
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
      <MenuTrigger>
        <TooltipTrigger delay={500}>
          <Button className={styles.addButton} aria-label={messages.games.addGame}>
            <ExpressiveShape shape="pentagon" className={styles.addButtonShape} />
            <Icon name="add" />
          </Button>
          <Tooltip className={styles.tooltip} placement="end" offset={12}>
            {messages.games.addGame}
          </Tooltip>
        </TooltipTrigger>
        <ActionMenu
          label={messages.games.addGame}
          items={addGameOptions}
          placement="end top"
          // Clears the rail, whose glass edge sits past the button.
          offset={24}
          onAction={option => {
            if (option === 'folder') {
              addGameFolder();
            } else {
              addExecutable.mutate();
            }
          }}
        />
      </MenuTrigger>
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
          const hasBadge = destination.to === '/settings' && isUpdateReady;
          return (
            <Link
              key={destination.to}
              href={destination.to}
              className={styles.destination}
              aria-label={hasBadge ? messages.navigation.settingsWithUpdateReady : undefined}
              aria-current={isActive ? 'page' : undefined}
            >
              <span className={styles.destinationIcon}>
                <Icon name={destination.iconName} isFilled={isActive} />
                {hasBadge && <span className={styles.badge} />}
              </span>
              {destination.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
