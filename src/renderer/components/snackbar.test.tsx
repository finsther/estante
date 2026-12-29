import {act, render, screen} from '@testing-library/react';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import * as motion from './prefers-reduced-motion';
import {Snackbar} from './snackbar';
import {useSnackbarStore} from './snackbar-store';

const prefersReducedMotion = vi.spyOn(motion, 'prefersReducedMotion');

function showAndDismiss(text: string): void {
  act(() => {
    useSnackbarStore.getState().showMessage(text);
  });
  act(() => {
    useSnackbarStore.getState().dismiss();
  });
}

describe('Snackbar', () => {
  beforeEach(() => {
    prefersReducedMotion.mockReturnValue(false);
  });

  it('keeps a dismissed message until it has left, out of reach', () => {
    render(<Snackbar />);
    showAndDismiss('Se guardó la copia.');

    const snackbar = screen.getByText('Se guardó la copia.').parentElement;
    expect(snackbar?.hasAttribute('inert')).toBe(true);
    act(() => {
      // The name React listens to where AnimationEvent is missing, as in jsdom.
      snackbar?.dispatchEvent(new Event('webkitAnimationEnd', {bubbles: true}));
    });

    expect(screen.queryByText('Se guardó la copia.')).toBeNull();
  });

  it('removes a dismissed message at once without motion', () => {
    prefersReducedMotion.mockReturnValue(true);
    render(<Snackbar />);

    showAndDismiss('Se guardó la copia.');

    expect(screen.queryByText('Se guardó la copia.')).toBeNull();
  });
});
