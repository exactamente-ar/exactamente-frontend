import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Testing Library no desmonta solo cuando `globals: true` viene de Vitest
// en vez de su propio auto-cleanup, así que lo hacemos explícito.
afterEach(() => {
  cleanup();
});

// jsdom no implementa matchMedia. Por defecto ninguna media query matchea
// (viewport mobile); los tests que necesitan otro viewport lo stubean.
if (typeof window !== 'undefined' && !window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList;
}
