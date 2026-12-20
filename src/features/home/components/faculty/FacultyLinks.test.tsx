import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('@/shared/services/api', () => ({
  getFacultyLinks: vi.fn(),
}));

import { getFacultyLinks, type Faculty } from '@/shared/services/api';
import FacultyLinks from './FacultyLinks';

const ok = <T,>(data: T) => ({ data, error: null });

const exactas: Faculty = {
  id: 'f1',
  name: 'Facultad de Ciencias Exactas',
  shortName: 'Exactas',
  imageUrl: null,
  logoUrl: null,
  description: null,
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

describe('FacultyLinks', () => {
  it('titles the block with the faculty short name, as a second-level heading', async () => {
    render(<FacultyLinks faculty={exactas} />);

    const region = await screen.findByRole('region', { name: 'Links de Exactas' });
    expect(within(region).getByRole('heading', { level: 2 })).toHaveTextContent('Links de Exactas');
  });

  it('falls back to the full name when the faculty has no short name', async () => {
    render(<FacultyLinks faculty={{ ...exactas, shortName: '' }} />);

    expect(
      await screen.findByRole('region', { name: 'Links de Facultad de Ciencias Exactas' }),
    ).toBeInTheDocument();
  });

  it('shows one menu trigger per section with just its name, no counters', async () => {
    render(<FacultyLinks faculty={exactas} />);

    const region = await screen.findByRole('region', { name: 'Links de Exactas' });
    const tramites = within(region).getByRole('button', { name: 'Trámites' });
    const comunidad = within(region).getByRole('button', { name: 'Comunidad' });

    expect(tramites).toHaveTextContent(/^Trámites$/);
    expect(comunidad).toHaveTextContent(/^Comunidad$/);
    expect(tramites).toHaveAttribute('aria-haspopup', 'menu');
    expect(tramites).toHaveAttribute('aria-expanded', 'false');
    expect(within(region).queryByRole('link')).not.toBeInTheDocument();
  });

  it('triggers look like links but keep a visible focus ring and a 44px target', async () => {
    render(<FacultyLinks faculty={exactas} />);

    const tramites = await screen.findByRole('button', { name: 'Trámites' });
    expect(tramites).toHaveClass(
      'underline',
      'min-h-11',
      'focus-visible:outline-2',
      'focus-visible:outline-white',
    );
  });

  it('opens the section links as menu items that are real links to a new tab', async () => {
    const user = userEvent.setup();
    render(<FacultyLinks faculty={exactas} />);
    const region = await screen.findByRole('region', { name: 'Links de Exactas' });

    await user.click(within(region).getByRole('button', { name: 'Trámites' }));

    const menu = screen.getByRole('menu', { name: 'Trámites' });
    expect(within(menu).getAllByRole('menuitem')).toHaveLength(2);
    const guarani = within(menu).getByRole('menuitem', { name: 'SIU Guaraní (pestaña nueva)' });
    expect(guarani.tagName).toBe('A');
    expect(guarani).toHaveAttribute('href', 'https://guarani.test');
    expect(guarani).toHaveAttribute('target', '_blank');
    expect(guarani).toHaveAttribute('rel', 'noopener noreferrer');
    expect(getFacultyLinks).toHaveBeenCalledWith('f1');
    // The menu floats in a portal, so opening it never moves the layout.
    expect(region.contains(menu)).toBe(false);
  });

  it('works from the keyboard: Enter opens, arrows move, Escape closes back on the trigger', async () => {
    const user = userEvent.setup();
    render(<FacultyLinks faculty={exactas} />);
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
    render(
      <>
        <p>Afuera</p>
        <FacultyLinks faculty={exactas} />
      </>,
    );

    await user.click(await screen.findByRole('button', { name: 'Trámites' }));
    expect(screen.getByRole('menu')).toBeInTheDocument();

    await user.click(screen.getByText('Afuera'));
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
  });

  it('reserves the block space while the links load, and drops it once they arrive', async () => {
    let resolve!: (value: ReturnType<typeof ok<typeof sections>>) => void;
    vi.mocked(getFacultyLinks).mockReturnValue(new Promise((r) => (resolve = r)));
    render(<FacultyLinks faculty={exactas} />);

    expect(screen.getByTestId('faculty-links-loading')).toHaveAttribute('aria-hidden', 'true');

    resolve(ok(sections));
    await screen.findByRole('region', { name: 'Links de Exactas' });
    expect(screen.queryByTestId('faculty-links-loading')).not.toBeInTheDocument();
  });

  it.each([
    ['has none', ok([])],
    ['only has empty sections', ok([{ id: 's1', name: 'Vacía', links: [] }])],
    ['fails to load them', { data: [], error: 'boom' }],
  ])('renders nothing when the faculty %s', async (_, result) => {
    vi.mocked(getFacultyLinks).mockResolvedValue(result as never);
    const { container } = render(<FacultyLinks faculty={exactas} />);

    await waitFor(() => expect(container).toBeEmptyDOMElement());
    expect(screen.queryByText('Vacía')).not.toBeInTheDocument();
  });

  it('renders nothing without a faculty', () => {
    const { container } = render(<FacultyLinks faculty={null} />);

    expect(container).toBeEmptyDOMElement();
    expect(getFacultyLinks).not.toHaveBeenCalled();
  });

  it('fetches the links of the new faculty when it changes', async () => {
    const { rerender } = render(<FacultyLinks faculty={exactas} />);
    await screen.findByRole('button', { name: 'Trámites' });

    vi.mocked(getFacultyLinks).mockResolvedValue(ok([]));
    rerender(<FacultyLinks faculty={{ ...exactas, id: 'f2', shortName: 'Ingeniería' }} />);

    await waitFor(() => expect(getFacultyLinks).toHaveBeenLastCalledWith('f2'));
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Trámites' })).not.toBeInTheDocument(),
    );
  });
});
