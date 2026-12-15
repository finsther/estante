import {useEffect, useState} from 'react';

const millisecondsPerMinute = 60_000;

function millisecondsUntilNextMinute(now: Date): number {
  return millisecondsPerMinute - (now.getSeconds() * 1000 + now.getMilliseconds());
}

export function useCurrentTime(): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timeout = setTimeout(() => {
      setNow(new Date());
    }, millisecondsUntilNextMinute(now));
    return () => {
      clearTimeout(timeout);
    };
  }, [now]);

  return now;
}
