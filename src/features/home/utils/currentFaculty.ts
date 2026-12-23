import type { Faculty } from '@/shared/services/api';

/**
 * The faculty the home is showing right now, shared across islands.
 *
 * Each island is its own React root, but they all import this same module, so
 * module state is shared on the page (the pattern nanostores relies on). The
 * home publishes here; the header chip reads it. A null value means no island
 * on this page owns the faculty, i.e. we are not on the home.
 */
let current: Faculty | null = null;
const listeners = new Set<() => void>();

export function getCurrentFaculty(): Faculty | null {
  return current;
}

export function publishCurrentFaculty(faculty: Faculty | null): void {
  if (faculty === current) return;
  current = faculty;
  listeners.forEach((listener) => listener());
}

export function subscribeCurrentFaculty(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
