// jsdom does not lay pages out, so it has neither scrolling nor resize observation.
window.scrollTo = () => undefined;
Element.prototype.scrollIntoView = () => undefined;

window.ResizeObserver = class {
  observe(): void {
    // Nothing is ever resized without layout.
  }

  unobserve(): void {
    // Nothing is observed without layout.
  }

  disconnect(): void {
    // Nothing is observed without layout.
  }
};
