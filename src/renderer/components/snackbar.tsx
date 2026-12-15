import {useEffect} from 'react';
import styles from './snackbar.module.css';
import {useSnackbarStore} from './snackbar-store';

const visibleDurationInMilliseconds = 4000;

export function Snackbar() {
  const message = useSnackbarStore(state => state.message);
  const messageNumber = useSnackbarStore(state => state.messageNumber);
  const dismiss = useSnackbarStore(state => state.dismiss);

  useEffect(() => {
    const timeout = setTimeout(dismiss, visibleDurationInMilliseconds);
    return () => {
      clearTimeout(timeout);
    };
  }, [messageNumber, dismiss]);

  return (
    <div className={styles.region} aria-live="polite">
      {message !== undefined && (
        <p key={messageNumber} className={styles.snackbar}>
          {message}
        </p>
      )}
    </div>
  );
}
