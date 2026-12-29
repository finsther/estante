// Animations started from scripts take no custom properties, only their values.
export function easingToken(element: Element, name: string): string {
  return getComputedStyle(element).getPropertyValue(name).trim();
}
