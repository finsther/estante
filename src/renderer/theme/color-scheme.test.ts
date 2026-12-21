import {describe, expect, it} from 'vitest';
import {applyColorScheme, type ContrastLevel, createColorScheme} from './color-scheme';
import designTokens from './tokens.css?raw';

const REFERENCE_SEED_COLOR = '#009c9a';

const tokenSelectors: Record<ContrastLevel, string> = {
  standard: ':root {',
  medium: ":root[data-contrast='medium'] {",
  high: ":root[data-contrast='high'] {",
};

function designTokenColors(contrastLevel: ContrastLevel): Record<string, string> {
  const blockStart = designTokens.indexOf(tokenSelectors[contrastLevel]);
  const block = designTokens.slice(blockStart, designTokens.indexOf('}', blockStart));
  const colors: Record<string, string> = {};
  for (const [, propertyName = '', value = ''] of block.matchAll(
    /(--md-sys-color-[a-z-]+): (#[0-9a-f]{6});/g,
  )) {
    colors[propertyName] = value;
  }
  return colors;
}

describe('createColorScheme', () => {
  it.each(['standard', 'medium', 'high'] as const)(
    'matches the design tokens for the reference cover color at %s contrast',
    contrastLevel => {
      const colorScheme = createColorScheme(
        {kind: 'gameImage', seedColor: REFERENCE_SEED_COLOR},
        contrastLevel,
      );

      expect(colorScheme).toEqual(designTokenColors(contrastLevel));
    },
  );

  it('keeps the error colors when the source color changes', () => {
    const fromCover = createColorScheme({kind: 'gameImage', seedColor: '#cf4b42'}, 'standard');
    const fromChosenColor = createColorScheme(
      {kind: 'chosenColor', seedColor: '#4a78d0'},
      'standard',
    );

    expect(fromCover['--md-sys-color-primary']).not.toBe(fromChosenColor['--md-sys-color-primary']);
    expect(fromCover['--md-sys-color-error']).toBe(fromChosenColor['--md-sys-color-error']);
  });
});

describe('applyColorScheme', () => {
  it('sets every color role on the element', () => {
    const element = document.createElement('div');

    applyColorScheme({'--md-sys-color-primary': '#63d8d6'}, element);

    expect(element.style.getPropertyValue('--md-sys-color-primary')).toBe('#63d8d6');
  });
});
