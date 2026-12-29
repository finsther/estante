import {useState} from 'react';

// What was last shown, so it stays on screen while it closes.
export function useLastDefined<Value>(value: Value | undefined): Value | undefined {
  const [lastValue, setLastValue] = useState(value);
  if (value !== undefined && value !== lastValue) {
    setLastValue(value);
  }
  return value ?? lastValue;
}
