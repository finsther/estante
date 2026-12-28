import {useMutation} from '@tanstack/react-query';
import {onlineStores, type OnlineStore} from '../../../shared/model/game';
import {Button} from '../../components/button';
import {Icon} from '../../components/icon';
import {useSnackbarStore} from '../../components/snackbar-store';
import {messages} from '../../messages';
import {storeIconNames} from '../games/store-icon-names';
import styles from './settings-screen.module.css';

const storeMessages = messages.settings.storeLibraries;

function StoreLibraryRow({store}: {store: OnlineStore}) {
  const showMessage = useSnackbarStore(state => state.showMessage);
  const syncStoreLibrary = useMutation({
    mutationFn: () => window.estante.syncStoreLibrary({store}),
    onSuccess: result => {
      showMessage(
        result.ok
          ? storeMessages.gamesAdded(result.value.addedGameCount, store)
          : storeMessages.errors[result.error.code](store),
      );
    },
  });

  return (
    <li className={styles.row}>
      <Icon name={storeIconNames[store]} className={styles.rowIcon} />
      <span className={styles.rowTitle}>{messages.stores[store]}</span>
      <Button
        variant="outlined"
        iconName="refresh"
        aria-label={storeMessages.syncStore(store)}
        isDisabled={syncStoreLibrary.isPending}
        onPress={() => {
          syncStoreLibrary.mutate();
        }}
      >
        {storeMessages.sync}
      </Button>
    </li>
  );
}

export function StoreLibrariesCard() {
  return (
    <section className={styles.card} aria-labelledby="store-libraries-heading">
      <h2 id="store-libraries-heading" className={styles.cardHeading}>
        {storeMessages.heading}
      </h2>
      <p className={styles.cardMessage}>{storeMessages.description}</p>
      <ul className={styles.rows}>
        {onlineStores.map(store => (
          <StoreLibraryRow key={store} store={store} />
        ))}
      </ul>
    </section>
  );
}
