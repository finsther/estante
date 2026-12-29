import type {TextField} from './on-screen-keyboard-store';

function isTextField(element: Element | null): element is TextField {
  return (
    element instanceof HTMLTextAreaElement ||
    (element instanceof HTMLInputElement && !['checkbox', 'radio'].includes(element.type))
  );
}

export function focusedTextField(): TextField | undefined {
  const focusedElement = document.activeElement;
  return isTextField(focusedElement) && !focusedElement.readOnly ? focusedElement : undefined;
}

// Accepting on such a field chooses its highlighted result instead of writing in it.
export function hasHighlightedResult(field: TextField): boolean {
  return field.matches('[role="combobox"][aria-activedescendant]');
}

export function isEmptySearch(field: TextField): boolean {
  return field.matches('[role="combobox"]') && field.value === '';
}
