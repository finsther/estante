import {render, screen} from '@testing-library/react';
import {afterEach, beforeEach, expect, it, vi} from 'vitest';
import * as motion from '../../components/prefers-reduced-motion';
import {useGameMovement} from './use-game-movement';

const CARD_HEIGHT = 100;
const VISIBLE_HEIGHT = 250;
const prefersReducedMotion = vi.spyOn(motion, 'prefersReducedMotion');
const animate = vi.fn();

interface CardsProperties {
  names: readonly string[];
  appearance?: 'grow' | 'fade';
}

function Cards({names, appearance = 'grow'}: CardsProperties) {
  const listReference = useGameMovement(appearance);
  return (
    <div style={{overflowY: 'auto'}}>
      <div ref={listReference}>
        {names.map(name => (
          <div key={name}>{name}</div>
        ))}
      </div>
    </div>
  );
}

function firstFrames(): Record<string, unknown> {
  return Object.fromEntries(
    animate.mock.contexts.map((card, index) => [
      (card as HTMLElement).textContent,
      (animate.mock.calls[index]?.[0] as unknown[])[0],
    ]),
  );
}

async function changeCards(from: readonly string[], to: readonly string[]): Promise<void> {
  const {rerender} = render(<Cards names={from} />);
  rerender(<Cards names={to} />);
  await Promise.resolve();
}

// jsdom has no layout: each card takes a row of its own.
beforeEach(() => {
  prefersReducedMotion.mockReturnValue(false);
  Element.prototype.animate = animate;
  vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function (
    this: HTMLElement,
  ) {
    return [...(this.parentElement?.children ?? [])].indexOf(this) * CARD_HEIGHT;
  });
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(CARD_HEIGHT);
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(VISIBLE_HEIGHT);
  vi.stubGlobal(
    'ResizeObserver',
    class {
      readonly #onResize: () => void;

      constructor(onResize: () => void) {
        this.#onResize = onResize;
      }

      observe(): void {
        this.#onResize();
      }

      disconnect(): void {
        // Nothing is ever resized without layout.
      }
    },
  );
});

afterEach(() => {
  animate.mockClear();
  vi.unstubAllGlobals();
});

it('slides the cards that stay on screen from their previous place', async () => {
  await changeCards(['Celeste', 'Hades', 'Tunic'], ['Hades', 'Tunic']);

  expect(screen.queryByText('Celeste')).toBeNull();
  expect(firstFrames()).toEqual({
    Hades: {translate: '0px 100px'},
    Tunic: {translate: '0px 100px'},
  });
});

it('makes a card from outside the screen appear in its place', async () => {
  await changeCards(['Celeste', 'Hades', 'Inside', 'Portal', 'Tunic'], ['Celeste', 'Tunic']);

  expect(firstFrames()).toEqual({Tunic: {opacity: 0, scale: 0.9}});
});

it('only fades in a row from outside the screen', async () => {
  const {rerender} = render(
    <Cards names={['Celeste', 'Hades', 'Inside', 'Tunic']} appearance="fade" />,
  );
  rerender(<Cards names={['Tunic']} appearance="fade" />);
  await Promise.resolve();

  expect(firstFrames()).toEqual({Tunic: {opacity: 0}});
});

it('leaves the cards still without motion', async () => {
  prefersReducedMotion.mockReturnValue(true);

  await changeCards(['Celeste', 'Hades'], ['Hades']);

  expect(animate).not.toHaveBeenCalled();
});
