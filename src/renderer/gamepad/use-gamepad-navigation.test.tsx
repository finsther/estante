import {act, render, screen} from '@testing-library/react';
import {afterEach, beforeEach, expect, it, vi} from 'vitest';
import type {GamepadState} from './gamepad-command-reader';
import {useGamepadNavigation} from './use-gamepad-navigation';

const FRAME_IN_MILLISECONDS = 16;
const ACCEPT_BUTTON = 0;
const BACK_BUTTON = 1;

const onPlay = vi.fn();
const onLeaveSection = vi.fn();
const hasFocus = vi.spyOn(document, 'hasFocus');
const getGamepads = vi.spyOn(navigator, 'getGamepads');
let connectedGamepads: (GamepadState | null)[] = [];

function Screen() {
  useGamepadNavigation(onLeaveSection);
  return (
    <button type="button" onClick={onPlay}>
      Jugar
    </button>
  );
}

function hold(...pressedButtons: number[]): void {
  connectedGamepads = [
    {
      mapping: 'standard',
      axes: [0, 0, 0, 0],
      buttons: [...Array(17).keys()].map(index => ({pressed: pressedButtons.includes(index)})),
    },
    null,
  ];
  act(() => {
    vi.advanceTimersByTime(FRAME_IN_MILLISECONDS * 2);
  });
}

function changeWindowFocus(isFocused: boolean): void {
  hasFocus.mockReturnValue(isFocused);
  window.dispatchEvent(new Event(isFocused ? 'focus' : 'blur'));
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  hasFocus.mockReturnValue(true);
  connectedGamepads = [];
  getGamepads.mockImplementation(() => connectedGamepads as (Gamepad | null)[]);
  render(<Screen />);
  hold();
  window.dispatchEvent(new Event('gamepadconnected'));
  screen.getByRole('button').focus();
});

afterEach(() => {
  vi.useRealTimers();
});

it('presses the focused element and leaves the section', () => {
  hold(ACCEPT_BUTTON);
  expect(onPlay).toHaveBeenCalledOnce();
  hold(BACK_BUTTON);
  expect(onLeaveSection).toHaveBeenCalledOnce();
});

it('ignores the controller while another window is in front', () => {
  changeWindowFocus(false);
  hold(ACCEPT_BUTTON);
  hold();
  hold(BACK_BUTTON);
  expect(onPlay).not.toHaveBeenCalled();
  expect(onLeaveSection).not.toHaveBeenCalled();
});

it('ignores the button that was held when it came back to the front', () => {
  changeWindowFocus(false);
  hold(ACCEPT_BUTTON);
  changeWindowFocus(true);
  hold(ACCEPT_BUTTON);
  expect(onPlay).not.toHaveBeenCalled();
  hold();
  hold(ACCEPT_BUTTON);
  expect(onPlay).toHaveBeenCalledOnce();
});
