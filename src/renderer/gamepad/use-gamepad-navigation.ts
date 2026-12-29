import {useEffect, useEffectEvent} from 'react';
import {closeTopLayer, isLayerOpen, moveFocus, pressFocusedElement} from './focus-navigation';
import {
  focusedTextField,
  hasHighlightedResult,
  isEmptySearch,
} from '../on-screen-keyboard/focused-text-field';
import {useOnScreenKeyboardStore} from '../on-screen-keyboard/on-screen-keyboard-store';
import {createGamepadCommandReader, type GamepadCommand} from './gamepad-command-reader';

function accept(): void {
  const field = focusedTextField();
  if (field !== undefined && !hasHighlightedResult(field)) {
    useOnScreenKeyboardStore.getState().openFor(field);
    return;
  }
  pressFocusedElement();
  // A search that opens empty is there to be written in, although A would already choose its first result.
  requestAnimationFrame(() => {
    const openedField = focusedTextField();
    if (openedField !== undefined && openedField !== field && isEmptySearch(openedField)) {
      useOnScreenKeyboardStore.getState().openFor(openedField);
    }
  });
}

function writeInFocusedField(): void {
  const field = focusedTextField();
  if (field !== undefined) {
    useOnScreenKeyboardStore.getState().openFor(field);
  }
}

export function useGamepadNavigation(onLeaveSection: () => void): void {
  const runCommand = useEffectEvent((command: GamepadCommand) => {
    const keyboard = useOnScreenKeyboardStore.getState();
    if (keyboard.field !== undefined) {
      keyboard.runCommand(command);
      return;
    }
    switch (command) {
      case 'accept': {
        accept();
        break;
      }
      case 'insertSpace': {
        writeInFocusedField();
        break;
      }
      case 'back': {
        if (isLayerOpen()) {
          closeTopLayer();
        } else {
          onLeaveSection();
        }
        break;
      }
      case 'up':
      case 'down':
      case 'left':
      case 'right': {
        moveFocus(command);
        break;
      }
      default:
    }
  });

  useEffect(() => {
    const commandReader = createGamepadCommandReader();
    let animationFrame: number | undefined;

    function readGamepads(now: number): void {
      animationFrame = requestAnimationFrame(readGamepads);
      for (const command of commandReader.readCommands(navigator.getGamepads(), now)) {
        runCommand(command);
      }
    }

    function stopReading(): void {
      if (animationFrame !== undefined) {
        cancelAnimationFrame(animationFrame);
        animationFrame = undefined;
      }
    }

    // A game in front has the controller for itself.
    function readWhileFocused(): void {
      stopReading();
      if (document.hasFocus() && navigator.getGamepads().some(gamepad => gamepad !== null)) {
        animationFrame = requestAnimationFrame(readGamepads);
      }
    }

    // The button that quit the game may still be held when Estante comes back to the front.
    function resumeReading(): void {
      commandReader.ignoreUntilReleased();
      readWhileFocused();
    }

    readWhileFocused();
    window.addEventListener('gamepadconnected', readWhileFocused);
    window.addEventListener('gamepaddisconnected', readWhileFocused);
    window.addEventListener('focus', resumeReading);
    window.addEventListener('blur', stopReading);
    return () => {
      stopReading();
      window.removeEventListener('gamepadconnected', readWhileFocused);
      window.removeEventListener('gamepaddisconnected', readWhileFocused);
      window.removeEventListener('focus', resumeReading);
      window.removeEventListener('blur', stopReading);
    };
  }, []);
}
