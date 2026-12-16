const tabbableSelector = 'a[href], button, input, select, textarea, [tabindex]';
// React Aria treats each collection as a single tab stop and moves inside it with the arrow keys.
const collectionSelector = '[role="grid"], [role="listbox"], [role="treegrid"]';

function tabbableElements(root: Element): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(tabbableSelector)].filter(
    element =>
      element.tabIndex >= 0 &&
      !element.matches(':disabled') &&
      element.closest('[hidden], [inert]') === null,
  );
}

// The section on screen sits right after its destination in the rail, so Tab walks through it
// before moving on to the next destination.
function sectionTabOrder(application: Element, navigationRail: Element): HTMLElement[] {
  const railElements = tabbableElements(navigationRail);
  const sectionElements = tabbableElements(application).filter(
    element => !navigationRail.contains(element),
  );
  const activeDestinationIndex = railElements.findIndex(
    element => element.getAttribute('aria-current') === 'page',
  );
  return railElements.toSpliced(activeDestinationIndex + 1, 0, ...sectionElements);
}

export function nextInSectionTabOrder(
  application: Element,
  navigationRail: Element,
  focusedElement: Element,
  isBackward: boolean,
): HTMLElement | undefined {
  const tabOrder = sectionTabOrder(application, navigationRail);
  const tabStop = focusedElement.closest(collectionSelector) ?? focusedElement;
  const tabStopPositions = tabOrder.flatMap((element, index) =>
    tabStop.contains(element) ? [index] : [],
  );
  const firstPosition = tabStopPositions.at(0);
  const lastPosition = tabStopPositions.at(-1);
  if (firstPosition === undefined || lastPosition === undefined) {
    return undefined;
  }
  const nextPosition = isBackward ? firstPosition - 1 : lastPosition + 1;
  return tabOrder.at(nextPosition % tabOrder.length);
}
