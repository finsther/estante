import {useEffect} from 'react';
import {applyColorScheme, type ColorSource, createColorScheme} from './color-scheme';

export function useDynamicColorScheme({kind, seedColor}: ColorSource): void {
  useEffect(() => {
    applyColorScheme(createColorScheme({kind, seedColor}, 'standard'), document.documentElement);
  }, [kind, seedColor]);
}
