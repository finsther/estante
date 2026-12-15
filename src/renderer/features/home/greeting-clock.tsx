import {messages} from '../../messages';
import styles from './greeting-clock.module.css';

export function GreetingClock({now}: {now: Date}) {
  const {time, dayPeriod} = messages.home.clockTime(now);

  return (
    <div className={styles.greetingClock}>
      <p className={styles.greeting}>{messages.home.greeting(now)}</p>
      <p className={styles.time}>
        <time dateTime={now.toISOString()}>
          {time}
          {dayPeriod !== undefined && <small className={styles.dayPeriod}>{dayPeriod}</small>}
        </time>
      </p>
    </div>
  );
}
