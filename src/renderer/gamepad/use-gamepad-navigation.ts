import {useEffect, useEffectEvent} from 'react';
import {closeTopLayer, isLayerOpen, moveFocus, pressFocusedElement} from './focus-navigation';
import {createGamepadCommandReader, type GamepadCommand} from './gamepad-command-reader';

export function useGamepadNavigation(onLeaveSection: () => void): void {
  const runCommand = useEffectEvent((command: GamepadCommand) => {
    switch (command) {
      case 'accept': {
        pressFocusedElement();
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
      default: {
        moveFocus(command);
      }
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
