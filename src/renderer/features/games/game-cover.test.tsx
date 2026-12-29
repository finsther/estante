import {fireEvent, render} from '@testing-library/react';
import {expect, it, vi} from 'vitest';
import {GameCover} from './game-cover';

const isComplete = vi.spyOn(HTMLImageElement.prototype, 'complete', 'get');

function renderedCover(coverUrl: string): HTMLImageElement {
  const {container} = render(<GameCover gameName="Hades" coverUrl={coverUrl} />);
  const image = container.querySelector('img');
  if (image === null) {
    throw new Error('The cover has no image');
  }
  return image;
}

it('hides a cover until it has loaded', () => {
  isComplete.mockReturnValue(false);
  const cover = renderedCover('estante-image://saved/hades.png');
  expect(cover.dataset.loading).toBe('pending');

  fireEvent.load(cover);

  expect(cover.dataset.loading).toBe('justFinished');
});

it('shows a cover that was already loaded from the start', () => {
  isComplete.mockReturnValue(true);

  expect(renderedCover('estante-image://saved/hades.png').dataset.loading).toBe('finished');
});
