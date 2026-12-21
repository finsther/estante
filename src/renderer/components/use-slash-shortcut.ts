import {useEffect, useEffectEvent} from 'react';

// "/" is typed, not a shortcut, while a field has focus or another layer is open.
function isTypingOrInAnotherLayer(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      target.closest('input, textarea, select, [role="dialog"], [role="menu"]') !== null)
  );
}

export function useSlashShortcut(onSlash: () => void): void {
  const respondToSlash = useEffectEvent(onSlash);

  useEffect(() => {
    function listenForSlash(event: KeyboardEvent) {
      if (
        event.key !== '/' ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        isTypingOrInAnotherLayer(event.target)
      ) {
        return;
      }
      event.preventDefault();
      respondToSlash();
    }
    window.addEventListener('keydown', listenForSlash);
    return () => {
      window.removeEventListener('keydown', listenForSlash);
    };
  }, []);
}
