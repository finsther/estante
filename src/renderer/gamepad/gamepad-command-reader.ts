import type {Direction} from './spatial-navigation';

export type GamepadCommand =
  | Direction
  | 'accept'
  | 'back'
  | 'erase'
  | 'insertSpace'
  | 'moveCaretBack'
  | 'moveCaretForward'
  | 'finish';

export type GamepadState = Pick<Gamepad, 'mapping' | 'axes'> & {
  readonly buttons: readonly Pick<GamepadButton, 'pressed'>[];
};

interface CommandInput {
  readonly command: GamepadCommand;
  readonly buttonIndex: number;
  readonly stick?: {readonly axisIndex: number; readonly sign: 1 | -1};
  readonly repeats: boolean;
}

// Positions in the standard layout: https://w3c.github.io/gamepad/#remapping
const commandInputs: readonly CommandInput[] = [
  {command: 'accept', buttonIndex: 0, repeats: false},
  {command: 'back', buttonIndex: 1, repeats: false},
  {command: 'erase', buttonIndex: 2, repeats: true},
  {command: 'insertSpace', buttonIndex: 3, repeats: false},
  {command: 'moveCaretBack', buttonIndex: 4, repeats: true},
  {command: 'moveCaretForward', buttonIndex: 5, repeats: true},
  {command: 'finish', buttonIndex: 9, repeats: false},
  {command: 'up', buttonIndex: 12, stick: {axisIndex: 1, sign: -1}, repeats: true},
  {command: 'down', buttonIndex: 13, stick: {axisIndex: 1, sign: 1}, repeats: true},
  {command: 'left', buttonIndex: 14, stick: {axisIndex: 0, sign: -1}, repeats: true},
  {command: 'right', buttonIndex: 15, stick: {axisIndex: 0, sign: 1}, repeats: true},
];

const STICK_THRESHOLD = 0.5;
const FIRST_REPEAT_DELAY_IN_MILLISECONDS = 400;
const REPEAT_INTERVAL_IN_MILLISECONDS = 120;

function isStickHeld({axes}: GamepadState, {axisIndex, sign}: {axisIndex: number; sign: 1 | -1}) {
  const position = axes[axisIndex] ?? 0;
  const otherPosition = axes[1 - axisIndex] ?? 0;
  // A tilted stick moves only along the axis it leans to the most.
  return position * sign > STICK_THRESHOLD && Math.abs(position) > Math.abs(otherPosition);
}

function isHeld(gamepad: GamepadState, {buttonIndex, stick}: CommandInput): boolean {
  return (
    gamepad.buttons[buttonIndex]?.pressed === true ||
    (stick !== undefined && isStickHeld(gamepad, stick))
  );
}

export interface GamepadCommandReader {
  readCommands: (gamepads: readonly (GamepadState | null)[], now: number) => GamepadCommand[];
  ignoreUntilReleased: () => void;
}

export function createGamepadCommandReader(): GamepadCommandReader {
  const nextRunTimes = new Map<GamepadCommand, number>();

  return {
    readCommands(gamepads, now) {
      const standardGamepads = gamepads.filter(gamepad => gamepad?.mapping === 'standard');
      const commands: GamepadCommand[] = [];
      for (const input of commandInputs) {
        const {command, repeats} = input;
        if (!standardGamepads.some(gamepad => gamepad !== null && isHeld(gamepad, input))) {
          nextRunTimes.delete(command);
          continue;
        }
        const nextRunTime = nextRunTimes.get(command);
        if (nextRunTime !== undefined && now < nextRunTime) {
          continue;
        }
        const delay =
          nextRunTime === undefined
            ? FIRST_REPEAT_DELAY_IN_MILLISECONDS
            : REPEAT_INTERVAL_IN_MILLISECONDS;
        nextRunTimes.set(command, repeats ? now + delay : Infinity);
        commands.push(command);
      }
      return commands;
    },
    ignoreUntilReleased() {
      for (const {command} of commandInputs) {
        nextRunTimes.set(command, Infinity);
      }
    },
  };
}
