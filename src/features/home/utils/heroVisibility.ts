/**
 * Whether the home hero's faculty title is on screen, shared across islands
 * (same module-state pattern as `currentFaculty`). The hero publishes it; the
 * header chip hides while it's true, since the hero already names the faculty.
 * False means no hero is claiming the screen: off the home, or scrolled past.
 */
let inView = false;
const listeners = new Set<() => void>();

export function getHeroInView(): boolean {
  return inView;
}

export function publishHeroInView(value: boolean): void {
  if (value === inView) return;
  inView = value;
  listeners.forEach((listener) => listener());
}

export function subscribeHeroInView(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
