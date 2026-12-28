import {describe, expect, it} from 'vitest';
import {createGamepadCommandReader, type GamepadState} from './gamepad-command-reader';

const ACCEPT_BUTTON = 0;
const BACK_BUTTON = 1;
const DOWN_BUTTON = 13;

function gamepadWith({
  pressedButtons = [],
  axes = [0, 0, 0, 0],
  mapping = 'standard',
}: {
  pressedButtons?: readonly number[];
  axes?: readonly number[];
  mapping?: GamepadMappingType;
}): GamepadState {
  return {
    mapping,
    axes,
    buttons: [...Array(17).keys()].map(index => ({pressed: pressedButtons.includes(index)})),
  };
}

describe('createGamepadCommandReader', () => {
  it('runs accept and back once for each press', () => {
    const reader = createGamepadCommandReader();
    const held = [gamepadWith({pressedButtons: [ACCEPT_BUTTON]})];
    expect(reader.readCommands(held, 0)).toEqual(['accept']);
    expect(reader.readCommands(held, 5000)).toEqual([]);
    expect(reader.readCommands([gamepadWith({})], 5016)).toEqual([]);
    expect(reader.readCommands(held, 5032)).toEqual(['accept']);
    expect(reader.readCommands([gamepadWith({pressedButtons: [BACK_BUTTON]})], 5048)).toEqual([
      'back',
    ]);
  });

  it('repeats a held direction after a pause', () => {
    const reader = createGamepadCommandReader();
    const held = [gamepadWith({pressedButtons: [DOWN_BUTTON]})];
    expect(reader.readCommands(held, 0)).toEqual(['down']);
    expect(reader.readCommands(held, 399)).toEqual([]);
    expect(reader.readCommands(held, 400)).toEqual(['down']);
    expect(reader.readCommands(held, 519)).toEqual([]);
    expect(reader.readCommands(held, 520)).toEqual(['down']);
  });

  it.each([
    {axes: [0, -1], expected: ['up']},
    {axes: [0, 1], expected: ['down']},
    {axes: [-1, 0], expected: ['left']},
    {axes: [1, 0], expected: ['right']},
    {axes: [0.9, 0.6], expected: ['right']},
    {axes: [0.3, -0.4], expected: []},
  ])('reads the left stick at $axes as $expected', ({axes, expected}) => {
    expect(createGamepadCommandReader().readCommands([gamepadWith({axes})], 0)).toEqual(expected);
  });

  it('ignores empty slots and controllers with an unknown layout', () => {
    const unknown = gamepadWith({pressedButtons: [ACCEPT_BUTTON], mapping: ''});
    expect(createGamepadCommandReader().readCommands([null, unknown], 0)).toEqual([]);
  });

  it('waits for the release of a button held since before', () => {
    const reader = createGamepadCommandReader();
    const held = [gamepadWith({pressedButtons: [ACCEPT_BUTTON]})];
    reader.ignoreUntilReleased();
    expect(reader.readCommands(held, 0)).toEqual([]);
    expect(reader.readCommands([gamepadWith({})], 16)).toEqual([]);
    expect(reader.readCommands(held, 32)).toEqual(['accept']);
  });
});
