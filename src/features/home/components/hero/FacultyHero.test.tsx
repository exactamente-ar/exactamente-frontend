import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('@/shared/services/api', () => ({
  getFacultyLinks: vi.fn(),
}));

import { getFacultyLinks, type Faculty } from '@/shared/services/api';
import { OPEN_FACULTY_CHANGE_EVENT } from '@/features/home/utils/facultyDialogEvents';
import FacultyHero from './FacultyHero';

const ok = <T,>(data: T) => ({ data, error: null });

const exactas: Faculty = {
  id: 'f1',
  name: 'Facultad de Ciencias Exactas',
  shortName: 'Exactas',
  imageUrl: 'https://files.test/exactas.webp',
  logoUrl: 'https://files.test/exactas-logo.png',
  description: 'Sistemas, Matemática y Física, en Tandil.',
};

const sections = [
  {
    id: 's1',
    name: 'Trámites',
    links: [
      { id: 'l1', label: 'SIU Guaraní', url: 'https://guarani.test' },
      { id: 'l2', label: 'Equivalencias', url: 'https://equivalencias.test' },
    ],
  },
  {
    id: 's2',
    name: 'Comunidad',
    links: [{ id: 'l3', label: 'Biblioteca', url: 'https://bib.test' }],
  },
];

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getFacultyLinks).mockResolvedValue(ok(sections));
});

describe('FacultyHero', () => {
  it('shows the faculty name as the page title, with its description and image', async () => {
    const { container } = render(<FacultyHero faculty={exactas} loading={false} />);

    // The eyebrow is visual only; screen readers hear the full name in the h1.
    expect(
      screen.getByRole('heading', { level: 1, name: 'Facultad de Ciencias Exactas' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Facultad de', { selector: 'p' })).toHaveAttribute(
      'aria-hidden',
      'true',
    );
    expect(screen.getByText(exactas.description!)).toBeInTheDocument();
    expect(screen.getByTestId('faculty-hero-background')).toHaveAttribute('src', exactas.imageUrl);
    const logo = screen.getByTestId('faculty-logo');
    expect(logo).toHaveAttribute('src', exactas.logoUrl);
    expect(logo).toHaveClass('object-contain');
    expect(container.querySelectorAll('img')).toHaveLength(2);
    await screen.findByRole('button', { name: /Trámites/ });
  });

  it('shows one menu trigger per section with just its name', async () => {
    render(<FacultyHero faculty={exactas} loading={false} />);

    const linksRegion = await screen.findByRole('region', { name: 'Links útiles' });
    const tramites = within(linksRegion).getByRole('button', { name: 'Trámites' });
    const comunidad = within(linksRegion).getByRole('button', { name: 'Comunidad' });

    expect(tramites).toHaveTextContent(/^Trámites$/);
    expect(comunidad).toHaveTextContent(/^Comunidad$/);
    expect(tramites).toHaveAttribute('aria-haspopup', 'menu');
    expect(tramites).toHaveAttribute('aria-expanded', 'false');
    expect(within(linksRegion).queryByRole('link')).not.toBeInTheDocument();
  });

  it('opens the section links as menu items that are real links to a new tab', async () => {
    const user = userEvent.setup();
    render(<FacultyHero faculty={exactas} loading={false} />);
    const linksRegion = await screen.findByRole('region', { name: 'Links útiles' });

    await user.click(within(linksRegion).getByRole('button', { name: 'Trámites' }));

    const menu = screen.getByRole('menu', { name: 'Trámites' });
    const items = within(menu).getAllByRole('menuitem');
    expect(items).toHaveLength(2);
    const guarani = within(menu).getByRole('menuitem', {
      name: 'SIU Guaraní (pestaña nueva)',
    });
    expect(guarani.tagName).toBe('A');
    expect(guarani).toHaveAttribute('href', 'https://guarani.test');
    expect(guarani).toHaveAttribute('target', '_blank');
    expect(guarani).toHaveAttribute('rel', 'noopener noreferrer');
    expect(getFacultyLinks).toHaveBeenCalledWith('f1');
  });

  it('floats the menu in a portal, outside the links layout', async () => {
    const user = userEvent.setup();
    render(<FacultyHero faculty={exactas} loading={false} />);
    const linksRegion = await screen.findByRole('region', { name: 'Links útiles' });

    await user.click(within(linksRegion).getByRole('button', { name: 'Trámites' }));

    const menu = screen.getByRole('menu', { name: 'Trámites' });
    expect(linksRegion.contains(menu)).toBe(false);
    expect(within(linksRegion).queryByRole('link')).not.toBeInTheDocument();
  });

  it('works from the keyboard: Enter opens, arrows move, Escape closes back on the trigger', async () => {
    const user = userEvent.setup();
    render(<FacultyHero faculty={exactas} loading={false} />);
    const tramites = await screen.findByRole('button', { name: 'Trámites' });

    tramites.focus();
    await user.keyboard('{Enter}');
    const menu = screen.getByRole('menu', { name: 'Trámites' });
    const [first, second] = within(menu).getAllByRole('menuitem');
    expect(first).toHaveFocus();

    await user.keyboard('{ArrowDown}');
    expect(second).toHaveFocus();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(tramites).toHaveFocus();
  });

  it('closes when clicking outside', async () => {
    const user = userEvent.setup();
    render(<FacultyHero faculty={exactas} loading={false} />);

    await user.click(await screen.findByRole('button', { name: 'Trámites' }));
    expect(screen.getByRole('menu')).toBeInTheDocument();

    await user.click(screen.getByRole('heading', { level: 1 }));
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
  });

  // Without it, the links block pops in under the hero and pushes the page down.
  it('reserves the links space while they load, and drops it once they arrive', async () => {
    let resolve!: (value: ReturnType<typeof ok<typeof sections>>) => void;
    vi.mocked(getFacultyLinks).mockReturnValue(new Promise((r) => (resolve = r)));
    render(<FacultyHero faculty={exactas} loading={false} />);

    const placeholder = screen.getByTestId('faculty-links-loading');
    expect(placeholder).toHaveAttribute('aria-hidden', 'true');

    resolve(ok(sections));
    await screen.findByRole('region', { name: 'Links útiles' });
    expect(screen.queryByTestId('faculty-links-loading')).not.toBeInTheDocument();
  });

  it('drops the reserved links space when the faculty has none', async () => {
    vi.mocked(getFacultyLinks).mockResolvedValue(ok([]));
    render(<FacultyHero faculty={exactas} loading={false} />);

    await waitFor(() =>
      expect(screen.queryByTestId('faculty-links-loading')).not.toBeInTheDocument(),
    );
    expect(screen.queryByRole('region', { name: 'Links útiles' })).not.toBeInTheDocument();
  });

  it('hides the links block when the faculty has no links', async () => {
    vi.mocked(getFacultyLinks).mockResolvedValue(ok([{ id: 's1', name: 'Vacía', links: [] }]));
    render(<FacultyHero faculty={exactas} loading={false} />);

    await waitFor(() => expect(getFacultyLinks).toHaveBeenCalled());
    expect(screen.queryByRole('region', { name: 'Links útiles' })).not.toBeInTheDocument();
    expect(screen.queryByText('Vacía')).not.toBeInTheDocument();
  });

  it('hides the links block when the links request fails', async () => {
    vi.mocked(getFacultyLinks).mockResolvedValue({ data: [], error: 'boom' });
    render(<FacultyHero faculty={exactas} loading={false} />);

    await waitFor(() => expect(getFacultyLinks).toHaveBeenCalled());
    expect(screen.queryByRole('region', { name: 'Links útiles' })).not.toBeInTheDocument();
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

  it('"Cambiar de facultad" asks for the change-faculty dialog and opens the change-faculty dialog', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    window.addEventListener(OPEN_FACULTY_CHANGE_EVENT, onOpen);
    render(<FacultyHero faculty={exactas} loading={false} />);

    await user.click(
      screen.getByRole('button', {
        name: 'Cambiar de facultad',
      }),
    );

    expect(onOpen).toHaveBeenCalledTimes(1);
    window.removeEventListener(OPEN_FACULTY_CHANGE_EVENT, onOpen);
  });

  it('"Explorar materias" shows a visible keyboard focus ring', () => {
    render(<FacultyHero faculty={exactas} loading={false} />);

    expect(screen.getByRole('link', { name: 'Explorar materias' })).toHaveClass(
      'focus-visible:outline-2',
      'focus-visible:outline-white',
    );
  });

  it('fetches the links of the new faculty when it changes', async () => {
    const { rerender } = render(<FacultyHero faculty={exactas} loading={false} />);
    await screen.findByRole('button', { name: /Trámites/ });

    vi.mocked(getFacultyLinks).mockResolvedValue(ok([]));
    rerender(
      <FacultyHero
        faculty={{ ...exactas, id: 'f2', name: 'Facultad de Ingeniería', shortName: 'Ingeniería' }}
        loading={false}
      />,
    );

    expect(screen.getByRole('heading', { level: 1, name: /Ingeniería/ })).toBeInTheDocument();
    await waitFor(() => expect(getFacultyLinks).toHaveBeenLastCalledWith('f2'));
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: /Trámites/ })).not.toBeInTheDocument(),
    );
  });

  it('while the faculty loads shows a busy placeholder, and nothing if it never arrives', () => {
    const { rerender, container } = render(<FacultyHero faculty={null} loading />);
    expect(screen.getByTestId('faculty-hero-loading')).toHaveAttribute('aria-busy', 'true');

    rerender(<FacultyHero faculty={null} loading={false} />);
    expect(container).toBeEmptyDOMElement();
  });
});
