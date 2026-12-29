import {useEffect, useState, type CSSProperties} from 'react';
import {Button} from 'react-aria-components';
import {prefersReducedMotion} from './prefers-reduced-motion';
import styles from './snackbar.module.css';
import {useSnackbarStore} from './snackbar-store';
import {useLastDefined} from './use-last-defined';

const MILLISECONDS_PER_SECOND = 1000;
const visibleSeconds = 4;
// A message with an action stays longer, so there is time to reach its button with the keyboard.
const visibleSecondsWithAction = 8;

// Seen, not announced: a screen reader would otherwise read every second aloud.
function Countdown({seconds}: {seconds: number}) {
  const [remainingSeconds, setRemainingSeconds] = useState(seconds);

  useEffect(() => {
    const interval = setInterval(() => {
      setRemainingSeconds(previous => Math.max(previous - 1, 0));
    }, MILLISECONDS_PER_SECOND);
    return () => {
      clearInterval(interval);
    };
  }, []);

  return (
    <>
      <span className={styles.remainingSeconds} aria-hidden="true">
        {remainingSeconds}
      </span>
      <span
        className={styles.remainingTime}
        style={{'--snackbar-visible-duration': `${String(seconds)}s`} as CSSProperties}
        aria-hidden="true"
      />
    </>
  );
}

export function Snackbar() {
  const message = useSnackbarStore(state => state.message);
  const messageNumber = useSnackbarStore(state => state.messageNumber);
  const dismiss = useSnackbarStore(state => state.dismiss);
  const pressAction = useSnackbarStore(state => state.pressAction);
  const shownMessage = useLastDefined(message);
  const [goneMessageNumber, setGoneMessageNumber] = useState(messageNumber);
  const isLeaving = message === undefined;
  const isGone = goneMessageNumber === messageNumber || prefersReducedMotion();
  const seconds = shownMessage?.action === undefined ? visibleSeconds : visibleSecondsWithAction;

  useEffect(() => {
    if (message === undefined) {
      return;
    }
    const timeout = setTimeout(dismiss, seconds * MILLISECONDS_PER_SECOND);
    return () => {
      clearTimeout(timeout);
    };
  }, [message, seconds, dismiss]);

  return (
    // A top layer stays visible and readable while a modal dialog hides the rest of the window.
    <div className={styles.region} aria-live="polite" data-react-aria-top-layer>
      {shownMessage !== undefined && !(isLeaving && isGone) && (
        <div
          key={messageNumber}
          className={styles.snackbar}
          data-leaving={isLeaving || undefined}
          inert={isLeaving}
          onAnimationEnd={event => {
            if (isLeaving && event.target === event.currentTarget) {
              setGoneMessageNumber(messageNumber);
            }
          }}
        >
          <p className={styles.text}>{shownMessage.text}</p>
          {shownMessage.action !== undefined && (
            <>
              <Countdown seconds={seconds} />
              <Button className={styles.action} onPress={pressAction}>
                {shownMessage.action.label}
              </Button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
