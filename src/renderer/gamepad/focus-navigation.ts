import {closestInDirection, type Direction} from './spatial-navigation';

// Rows, options and menu items take focus from code even when Tab skips them.
const collectionItemSelector = [
  '[role="row"][tabindex]',
  '[role="option"][tabindex]',
  '[role^="menuitem"][tabindex]',
  '[role="columnheader"][aria-sort]',
].join(', ');
const controlSelector = 'a[href], button, input, textarea';
const activeDestinationSelector = '[aria-current="page"]';
// Coming from outside, the focus lands on the current element of these instead of the closest one.
const groupSelector = 'nav, [role="listbox"]';
const currentGroupElementSelector = `${activeDestinationSelector}, [role="option"][aria-selected="true"]`;

const arrowKeys: Record<Direction, string> = {
  up: 'ArrowUp',
  down: 'ArrowDown',
  left: 'ArrowLeft',
  right: 'ArrowRight',
};

// React Aria makes everything behind an open dialog or menu inert.
function isBehindAnotherLayer(element: Element): boolean {
  return element.closest('[inert], [aria-hidden="true"]') !== null;
}

function isInsideCollectionItem(element: Element): boolean {
  return element.parentElement?.closest(collectionItemSelector) != null;
}

function canTakeFocus(element: HTMLElement): boolean {
  return (
    (element.matches(collectionItemSelector) || element.tabIndex >= 0) &&
    !element.matches(':disabled, [aria-disabled="true"]') &&
    !isBehindAnotherLayer(element) &&
    !isInsideCollectionItem(element) &&
    element.checkVisibility({visibilityProperty: true})
  );
}

function focusableElements(): HTMLElement[] {
  return [
    ...document.querySelectorAll<HTMLElement>(`${collectionItemSelector}, ${controlSelector}`),
  ].filter(element => canTakeFocus(element));
}

function pressKey(target: Element, key: string): {wasHandled: boolean} {
  const options = {key, code: key, bubbles: true, cancelable: true};
  const wasHandled = !target.dispatchEvent(new KeyboardEvent('keydown', options));
  target.dispatchEvent(new KeyboardEvent('keyup', options));
  return {wasHandled};
}

function focusWithVisibleRing(element: HTMLElement): void {
  // React Aria draws the focus ring after a key press. Sent to the document, no component handles it.
  pressKey(document.documentElement, 'ArrowDown');
  element.focus();
}

function closestTo(
  origin: Element,
  direction: Direction,
  candidates: readonly HTMLElement[],
): HTMLElement | undefined {
  return closestInDirection(
    origin.getBoundingClientRect(),
    direction,
    candidates.filter(candidate => candidate !== origin),
    candidate => candidate.getBoundingClientRect(),
  );
}

function startingElement(candidates: readonly HTMLElement[]): HTMLElement | undefined {
  const activeDestination = candidates.find(candidate =>
    candidate.matches(activeDestinationSelector),
  );
  return (
    (activeDestination && closestTo(activeDestination, 'right', candidates)) ?? candidates.at(0)
  );
}

export function moveFocus(direction: Direction): void {
  const focusedElement = document.activeElement;
  const candidates = focusableElements();
  const focusedCandidate = candidates.find(candidate => candidate === focusedElement);
  if (focusedCandidate === undefined) {
    const start = startingElement(candidates);
    if (start !== undefined) {
      focusWithVisibleRing(start);
    }
    return;
  }

  const isVertical = direction === 'up' || direction === 'down';
  // The results of a combobox never take focus: its field moves through them.
  if (
    isVertical &&
    focusedCandidate.matches('[role="combobox"]') &&
    pressKey(focusedCandidate, arrowKeys[direction]).wasHandled
  ) {
    return;
  }

  const nextElement = closestTo(focusedCandidate, direction, candidates);
  if (nextElement === undefined) {
    return;
  }
  const nextGroup = nextElement.closest(groupSelector);
  const isEnteringGroup = nextGroup !== null && !nextGroup.contains(focusedCandidate);
  if (isEnteringGroup) {
    focusWithVisibleRing(
      nextGroup.querySelector<HTMLElement>(currentGroupElementSelector) ?? nextElement,
    );
  } else if (nextElement.matches('[role="option"]')) {
    // The list moves by itself, so its selection follows the focus.
    pressKey(focusedCandidate, arrowKeys[direction]);
  } else {
    focusWithVisibleRing(nextElement);
  }
}

export function pressFocusedElement(): void {
  const focusedElement = document.activeElement;
  if (!(focusedElement instanceof HTMLElement)) {
    return;
  }
  // The browser only turns Enter into a click when the key comes from a real keyboard.
  if (focusedElement.matches('a[href], button, input[type="checkbox"]')) {
    focusedElement.click();
  } else {
    pressKey(focusedElement, 'Enter');
  }
}

export function isLayerOpen(): boolean {
  const activeDestination = document.querySelector(activeDestinationSelector);
  return activeDestination !== null && isBehindAnotherLayer(activeDestination);
}

function pressEscape(): void {
  pressKey(document.activeElement ?? document.body, 'Escape');
}

export function closeTopLayer(): void {
  const isTooltipShown = document.querySelector('[role="tooltip"]') !== null;
  pressEscape();
  // A tooltip keeps the first Escape for itself, so the layer under it needs another one.
  if (isTooltipShown) {
    requestAnimationFrame(pressEscape);
  }
}
