import {useEffect, useRef, useState} from 'react';
import {prefersReducedMotion} from '../../components/prefers-reduced-motion';
import {messages} from '../../messages';
import styles from './counted-playtime.module.css';

const COUNT_DURATION_IN_MILLISECONDS = 700;
const millisecondsPerMinute = 60_000;

function decelerated(progress: number): number {
  return 1 - (1 - progress) ** 3;
}

// Counts from the number on screen to the new one, a whole minute at a time.
function useCountedMilliseconds(target: number): number {
  const [counted, setCounted] = useState(0);
  const countedReference = useRef(0);

  useEffect(() => {
    const from = countedReference.current;
    const startedAt = performance.now();
    function show(milliseconds: number): void {
      countedReference.current = milliseconds;
      setCounted(milliseconds);
    }
    function countOn(now: number): void {
      const progress = Math.max(0, (now - startedAt) / COUNT_DURATION_IN_MILLISECONDS);
      if (progress >= 1 || prefersReducedMotion()) {
        show(target);
        return;
      }
      const minutes = (from + (target - from) * decelerated(progress)) / millisecondsPerMinute;
      show(Math.floor(minutes) * millisecondsPerMinute);
      frame = requestAnimationFrame(countOn);
    }
    let frame = requestAnimationFrame(countOn);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [target]);

  return counted;
}

export function CountedPlaytime({milliseconds}: {milliseconds: number}) {
  const countedMilliseconds = useCountedMilliseconds(milliseconds);

  return (
    <p className={styles.playtime}>
      <span className={styles.visuallyHidden}>{messages.statistics.playedTime(milliseconds)}</span>
      <span aria-hidden="true">{messages.statistics.playedTime(countedMilliseconds)}</span>
    </p>
  );
}
