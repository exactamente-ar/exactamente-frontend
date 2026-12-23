import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';

vi.mock('@/shared/services/api', () => ({
  getFacultyLinks: vi.fn(),
}));

import { getFacultyLinks, type Faculty } from '@/shared/services/api';
import { getHeroInView } from '@/features/home/utils/heroVisibility';
import { OPEN_FACULTY_CHANGE_EVENT } from '@/features/home/utils/facultyDialogEvents';
import FacultyHero from './FacultyHero';

const exactas: Faculty = {
  id: 'f1',
  name: 'Facultad de Ciencias Exactas',
  shortName: 'Exactas',
  imageUrl: 'https://files.test/exactas.webp',
  logoUrl: 'https://files.test/exactas-logo.png',
  description: 'Sistemas, Matemática y Física, en Tandil.',
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe('FacultyHero', () => {
  it('shows the faculty name as the page title, with its logo and background image', () => {
    const { container } = render(<FacultyHero faculty={exactas} loading={false} />);

    // The eyebrow is visual only; screen readers hear the full name in the h1.
    expect(
      screen.getByRole('heading', { level: 1, name: 'Facultad de Ciencias Exactas' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Facultad de', { selector: 'p' })).toHaveAttribute(
      'aria-hidden',
      'true',
    );
    // Compact: the search right below the name matters more than the blurb.
    expect(screen.queryByText(exactas.description!)).not.toBeInTheDocument();
    expect(screen.getByTestId('faculty-hero-background')).toHaveAttribute('src', exactas.imageUrl);
    const logo = screen.getByTestId('faculty-logo');
    expect(logo).toHaveAttribute('src', exactas.logoUrl);
    expect(logo).toHaveClass('object-contain');
    // A small logo beside the name, not a big circle that pushes the search down.
    expect(logo.parentElement).toHaveClass('size-12', 'md:size-16', 'bg-white');
    expect(container.querySelectorAll('img')).toHaveLength(2);
  });

  // They live under the subjects list (FacultyLinks), not in the hero.
  it('does not load nor show the faculty links', () => {
    render(<FacultyHero faculty={exactas} loading={false} />);

    expect(getFacultyLinks).not.toHaveBeenCalled();
    expect(screen.queryByTestId('faculty-links-loading')).not.toBeInTheDocument();
  });

  it('without logo, background or description shows a placeholder instead of a broken gap', () => {
    const { container } = render(
      <FacultyHero
        faculty={{ ...exactas, imageUrl: null, logoUrl: null, description: null }}
        loading={false}
      />,
    );

    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByTestId('faculty-logo-placeholder')).toBeInTheDocument();
    expect(screen.queryByText(exactas.description!)).not.toBeInTheDocument();
  });

  it('never uses the logo as the background, nor the background photo as the logo', () => {
    const { rerender } = render(
      <FacultyHero faculty={{ ...exactas, imageUrl: null }} loading={false} />,
    );
    expect(screen.queryByTestId('faculty-hero-background')).not.toBeInTheDocument();
    expect(screen.getByTestId('faculty-logo')).toHaveAttribute('src', exactas.logoUrl);

    rerender(<FacultyHero faculty={{ ...exactas, logoUrl: null }} loading={false} />);
    expect(screen.getByTestId('faculty-hero-background')).toHaveAttribute('src', exactas.imageUrl);
    expect(screen.queryByTestId('faculty-logo')).not.toBeInTheDocument();
    expect(screen.getByTestId('faculty-logo-placeholder')).toBeInTheDocument();
  });

  it('falls back to the placeholder when the logo fails to load', () => {
    const { rerender } = render(<FacultyHero faculty={exactas} loading={false} />);

    fireEvent.error(screen.getByTestId('faculty-logo'));
    expect(screen.queryByTestId('faculty-logo')).not.toBeInTheDocument();
    expect(screen.getByTestId('faculty-logo-placeholder')).toBeInTheDocument();

    // Another faculty gets its own chance to load its logo.
    rerender(
      <FacultyHero
        faculty={{ ...exactas, id: 'f2', logoUrl: 'https://files.test/other-logo.png' }}
        loading={false}
      />,
    );
    expect(screen.getByTestId('faculty-logo')).toHaveAttribute(
      'src',
      'https://files.test/other-logo.png',
    );
  });

  it('shows a name without the "Facultad de" prefix whole', () => {
    render(
      <FacultyHero faculty={{ ...exactas, name: 'Escuela Superior de Salud' }} loading={false} />,
    );

    expect(
      screen.getByRole('heading', { level: 1, name: 'Escuela Superior de Salud' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Facultad de')).not.toBeInTheDocument();
  });

  it('lets the user change faculty from the card', () => {
    const onOpen = vi.fn();
    window.addEventListener(OPEN_FACULTY_CHANGE_EVENT, onOpen);
    render(<FacultyHero faculty={exactas} loading={false} />);

    const button = screen.getByRole('button', { name: 'Cambiar de facultad' });
    // The name and logo are already in the card: the button doesn't repeat them.
    expect(button).not.toHaveTextContent('Exactas');
    fireEvent.click(button);

    expect(onOpen).toHaveBeenCalledTimes(1);
    window.removeEventListener(OPEN_FACULTY_CHANGE_EVENT, onOpen);
  });

  it('offers no faculty change without a faculty', () => {
    render(<FacultyHero faculty={null} loading={false} />);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('shows what it is given (the search and filters) inside the card, under the name', () => {
    render(
      <FacultyHero faculty={exactas} loading={false}>
        <input aria-label='Buscar' />
      </FacultyHero>,
    );

    const hero = screen.getByRole('region', { name: 'Facultad de Ciencias Exactas' });
    const search = screen.getByRole('textbox', { name: 'Buscar' });
    expect(hero.contains(search)).toBe(true);
    const title = screen.getByRole('heading', { level: 1 });
    expect(title.compareDocumentPosition(search) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  // The search never waits for the faculty: only the name part is a placeholder.
  it('while the faculty loads shows a busy placeholder for the name, and the search', () => {
    render(
      <FacultyHero faculty={null} loading>
        <input aria-label='Buscar' />
      </FacultyHero>,
    );

    const placeholder = screen.getByTestId('faculty-hero-loading');
    expect(placeholder).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Buscar' })).toBeInTheDocument();
    // Same animation as the subject card skeletons.
    expect(placeholder.querySelectorAll('.shimmer')).toHaveLength(3);
  });

  it('without a faculty still shows the search, with no name or placeholder', () => {
    render(
      <FacultyHero faculty={null} loading={false}>
        <input aria-label='Buscar' />
      </FacultyHero>,
    );

    expect(screen.queryByTestId('faculty-hero-loading')).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Buscar' })).toBeInTheDocument();
  });
});

// The header chip hides while the hero names the faculty; the hero reports it.
describe('FacultyHero visibility', () => {
  let observe: (entries: Array<{ isIntersecting: boolean }>) => void = () => {};

  beforeEach(() => {
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(cb: (entries: Array<{ isIntersecting: boolean }>) => void) {
          observe = cb;
        }
        observe() {}
        disconnect() {}
      },
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('publishes whether its title is on screen, and stops claiming it once unmounted', () => {
    const { unmount } = render(<FacultyHero faculty={exactas} loading={false} />);

    act(() => observe([{ isIntersecting: true }]));
    expect(getHeroInView()).toBe(true);

    act(() => observe([{ isIntersecting: false }]));
    expect(getHeroInView()).toBe(false);

    act(() => observe([{ isIntersecting: true }]));
    unmount();
    // Unknown again: the next hero has not reported yet.
    expect(getHeroInView()).toBeNull();
  });
});
