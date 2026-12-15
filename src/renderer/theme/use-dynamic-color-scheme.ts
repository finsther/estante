import {useEffect} from 'react';
import {applyColorScheme, createColorScheme} from './color-scheme';
import {useColorSourceStore} from './color-source-store';

export function useDynamicColorScheme(): void {
  const colorSource = useColorSourceStore(state => state.colorSource);
  useEffect(() => {
    applyColorScheme(createColorScheme(colorSource, 'standard'), document.documentElement);
  }, [colorSource]);
}
