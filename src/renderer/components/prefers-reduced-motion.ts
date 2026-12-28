// CSS already stops on its own; this is for the movement that scripts start.
export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
