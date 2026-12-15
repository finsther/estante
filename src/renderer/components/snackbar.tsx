import {useEffect} from 'react';
import {Button} from 'react-aria-components';
import styles from './snackbar.module.css';
import {useSnackbarStore} from './snackbar-store';

const visibleDurationInMilliseconds = 4000;
// A message with an action stays longer, so there is time to reach its button with the keyboard.
const visibleDurationWithActionInMilliseconds = 8000;

export function Snackbar() {
  const message = useSnackbarStore(state => state.message);
  const messageNumber = useSnackbarStore(state => state.messageNumber);
  const dismiss = useSnackbarStore(state => state.dismiss);
  const pressAction = useSnackbarStore(state => state.pressAction);

  useEffect(() => {
    if (message === undefined) {
      return;
    }
    const timeout = setTimeout(
      dismiss,
      message.action === undefined
        ? visibleDurationInMilliseconds
        : visibleDurationWithActionInMilliseconds,
    );
    return () => {
      clearTimeout(timeout);
    };
  }, [message, dismiss]);

  return (
    <div className={styles.region} aria-live="polite">
      {message !== undefined && (
        <div key={messageNumber} className={styles.snackbar}>
          <p className={styles.text}>{message.text}</p>
          {message.action !== undefined && (
            <Button className={styles.action} onPress={pressAction}>
              {message.action.label}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
