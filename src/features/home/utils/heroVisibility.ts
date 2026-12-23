/**
 * Whether the home hero's faculty title is on screen, shared across islands
 * (same module-state pattern as `currentFaculty`). The hero publishes it; the
 * header chip hides while it's true, since the hero already names the faculty.
 * Null means no hero has reported yet (or there is none), so the chip can wait
 * instead of flashing before the home hero says it is on screen.
 */
let inView: boolean | null = null;
const listeners = new Set<() => void>();

export function getHeroInView(): boolean | null {
  return inView;
}

export function publishHeroInView(value: boolean | null): void {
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
