import {describe, expect, it} from 'vitest';
import {closestInterfaceLanguage} from './interface-language';

describe('closestInterfaceLanguage', () => {
  it.each([
    {locales: ['es-MX'], expected: 'es-MX'},
    {locales: ['es-419', 'en-US'], expected: 'es-MX'},
    {locales: ['en-GB', 'es-ES'], expected: 'en-US'},
    {locales: ['fr-FR', 'es'], expected: 'es-MX'},
    {locales: ['fr-FR'], expected: 'en-US'},
    {locales: [], expected: 'en-US'},
  ])('reads $locales as $expected', ({locales, expected}) => {
    expect(closestInterfaceLanguage(locales)).toBe(expected);
  });
});
