import {useMutation} from '@tanstack/react-query';
import {Button} from '../../components/button';
import {Icon} from '../../components/icon';
import {useSnackbarStore} from '../../components/snackbar-store';
import {messages} from '../../messages';
import {storeIconNames} from '../games/store-icon-names';
import styles from './settings-screen.module.css';

const steamMessages = messages.settings.steamLibrary;

export function SteamLibraryCard() {
  const showMessage = useSnackbarStore(state => state.showMessage);
  const syncSteamLibrary = useMutation({
    mutationFn: () => window.estante.syncSteamLibrary(),
    onSuccess: result => {
      showMessage(
        result.ok
          ? steamMessages.gamesAdded(result.value.addedGameCount)
          : steamMessages.errors[result.error.code],
      );
    },
  });

  return (
    <section className={styles.card} aria-labelledby="steam-library-heading">
      <h2 id="steam-library-heading" className={styles.cardHeading}>
        {steamMessages.heading}
      </h2>
      <div className={styles.row}>
        <Icon name={storeIconNames.steam} className={styles.rowIcon} />
        <div className={styles.rowText}>
          <span className={styles.rowTitle}>{steamMessages.title}</span>
          <span className={styles.rowSupportingText}>{steamMessages.description}</span>
        </div>
        <Button
          variant="outlined"
          iconName="refresh"
          isDisabled={syncSteamLibrary.isPending}
          onPress={() => {
            syncSteamLibrary.mutate();
          }}
        >
          {steamMessages.sync}
        </Button>
      </div>
    </section>
  );
}
