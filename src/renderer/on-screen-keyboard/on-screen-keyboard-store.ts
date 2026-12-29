import {create} from 'zustand';
import type {GamepadCommand} from '../gamepad/gamepad-command-reader';
import {keyRows, type Key, type KeyAction, type KeyPage, type KeyPosition} from './key-layout';
import {nextKeyPosition} from './key-navigation';

export type TextField = HTMLInputElement | HTMLTextAreaElement;
type Capitals = 'off' | 'next' | 'locked';

const nextCapitals: Record<Capitals, Capitals> = {off: 'next', next: 'locked', locked: 'off'};
const centerKey: KeyPosition = {row: 2, index: 4};

interface OnScreenKeyboardState {
  readonly field: TextField | undefined;
  readonly page: KeyPage;
  readonly capitals: Capitals;
  readonly highlightedKey: KeyPosition;
  openFor: (field: TextField) => void;
  close: () => void;
  highlight: (position: KeyPosition) => void;
  press: (key: Key) => void;
  runCommand: (command: GamepadCommand) => void;
}

export function isMultiline(field: TextField | undefined): boolean {
  return field instanceof HTMLTextAreaElement;
}

// The focus stays in the field and the keys are only highlighted, so the main process types where the caret is.
export const useOnScreenKeyboardStore = create<OnScreenKeyboardState>()((set, get) => {
  function runAction(action: KeyAction): void {
    switch (action) {
      case 'changePage': {
        set(({page}) => ({page: page === 'letters' ? 'symbols' : 'letters'}));
        break;
      }
      case 'changeCapitals': {
        set(({capitals}) => ({capitals: nextCapitals[capitals]}));
        break;
      }
      case 'moveCaretBack': {
        void window.estante.pressEditingKey({key: 'ArrowLeft'});
        break;
      }
      case 'moveCaretForward': {
        void window.estante.pressEditingKey({key: 'ArrowRight'});
        break;
      }
      case 'erase': {
        void window.estante.pressEditingKey({key: 'Backspace'});
        break;
      }
      case 'insertSpace': {
        void window.estante.insertText({text: ' '});
        break;
      }
      case 'insertLineBreak': {
        void window.estante.insertText({text: '\n'});
        break;
      }
      case 'finish': {
        get().close();
      }
    }
  }

  function currentRows(): readonly (readonly Key[])[] {
    const {page, field} = get();
    return keyRows(page, isMultiline(field));
  }

  return {
    field: undefined,
    page: 'letters',
    capitals: 'off',
    highlightedKey: centerKey,
    openFor(field) {
      set({field, page: 'letters', capitals: 'off', highlightedKey: centerKey});
    },
    close() {
      set({field: undefined});
    },
    highlight(position) {
      set({highlightedKey: position});
    },
    press(key) {
      if ('action' in key) {
        runAction(key.action);
        return;
      }
      const {capitals} = get();
      void window.estante.insertText({text: characterShown(key.character, capitals)});
      if (capitals === 'next') {
        set({capitals: 'off'});
      }
    },
    runCommand(command) {
      const {highlightedKey, press, highlight, close} = get();
      switch (command) {
        case 'accept': {
          const key = currentRows()[highlightedKey.row]?.[highlightedKey.index];
          if (key !== undefined) {
            press(key);
          }
          break;
        }
        case 'back': {
          close();
          break;
        }
        case 'up':
        case 'down':
        case 'left':
        case 'right': {
          highlight(nextKeyPosition(currentRows(), highlightedKey, command));
          break;
        }
        default: {
          runAction(command);
        }
      }
    },
  };
});

export function characterShown(character: string, capitals: Capitals): string {
  return capitals === 'off' ? character : character.toLocaleUpperCase();
}
