import {describe, expect, it} from 'vitest';
import {chooseSpanishText} from './choose-spanish-text';

describe('chooseSpanishText', () => {
  it.each([
    ["Latin America's Spanish first", {latam: 'Computadora', spanish: 'Ordenador'}, 'Computadora'],
    [
      "Spain's Spanish when the other one repeats the English text",
      {latam: 'Computer', spanish: 'Ordenador', english: 'Computer'},
      'Ordenador',
    ],
    [
      'English when nothing is translated',
      {latam: 'Computer', spanish: 'Computer', english: 'Computer'},
      'Computer',
    ],
    ['any text over an empty one', {latam: '', spanish: '', english: 'Computer'}, 'Computer'],
    ['nothing when there is no text', {latam: '', english: ''}, null],
  ])('chooses %s', (...[, texts, chosenText]) => {
    expect(chooseSpanishText(texts)).toBe(chosenText);
  });
});
