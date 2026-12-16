import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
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
    const images = container.querySelectorAll('img');
    expect([...images].every((img) => img.getAttribute('src') === exactas.imageUrl)).toBe(true);
    expect(images.length).toBeGreaterThan(0);
    await screen.findByText('SIU Guaraní');
  });

  it('groups the links by section and opens each one in a new tab, saying so', async () => {
    render(<FacultyHero faculty={exactas} loading={false} />);

    const linksRegion = await screen.findByRole('region', { name: 'Links de la facultad' });
    const tramites = within(linksRegion).getByRole('heading', { level: 3, name: 'Trámites' });
    expect(tramites).toBeInTheDocument();
    expect(
      within(linksRegion).getByRole('heading', { level: 3, name: 'Comunidad' }),
    ).toBeInTheDocument();

    const guarani = within(linksRegion).getByRole('link', { name: /SIU Guaraní/ });
    expect(guarani).toHaveAttribute('href', 'https://guarani.test');
    expect(guarani).toHaveAttribute('target', '_blank');
    expect(guarani).toHaveAttribute('rel', 'noopener noreferrer');
    expect(guarani).toHaveAccessibleName('SIU Guaraní (se abre en una pestaña nueva)');
    expect(getFacultyLinks).toHaveBeenCalledWith('f1');
  });

  it('hides the links block when the faculty has no links', async () => {
    vi.mocked(getFacultyLinks).mockResolvedValue(ok([{ id: 's1', name: 'Vacía', links: [] }]));
    render(<FacultyHero faculty={exactas} loading={false} />);

    await waitFor(() => expect(getFacultyLinks).toHaveBeenCalled());
    expect(screen.queryByRole('region', { name: 'Links de la facultad' })).not.toBeInTheDocument();
    expect(screen.queryByText('Vacía')).not.toBeInTheDocument();
  });

  it('hides the links block when the links request fails', async () => {
    vi.mocked(getFacultyLinks).mockResolvedValue({ data: [], error: 'boom' });
    render(<FacultyHero faculty={exactas} loading={false} />);

    await waitFor(() => expect(getFacultyLinks).toHaveBeenCalled());
    expect(screen.queryByRole('region', { name: 'Links de la facultad' })).not.toBeInTheDocument();
  });

  it('without image or description shows a placeholder instead of a broken gap', () => {
    const { container } = render(
      <FacultyHero faculty={{ ...exactas, imageUrl: null, description: null }} loading={false} />,
    );

    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByTestId('faculty-logo-placeholder')).toBeInTheDocument();
    expect(screen.queryByText(exactas.description!)).not.toBeInTheDocument();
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

  it('"Cambiar de facultad" asks for the change-faculty dialog and names the current faculty', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    window.addEventListener(OPEN_FACULTY_CHANGE_EVENT, onOpen);
    render(<FacultyHero faculty={exactas} loading={false} />);

    await user.click(
      screen.getByRole('button', {
        name: 'Cambiar de facultad. Actual: Facultad de Ciencias Exactas',
      }),
    );

    expect(onOpen).toHaveBeenCalledTimes(1);
    window.removeEventListener(OPEN_FACULTY_CHANGE_EVENT, onOpen);
  });

  it('fetches the links of the new faculty when it changes', async () => {
    const { rerender } = render(<FacultyHero faculty={exactas} loading={false} />);
    await screen.findByText('SIU Guaraní');

    vi.mocked(getFacultyLinks).mockResolvedValue(ok([]));
    rerender(
      <FacultyHero
        faculty={{ ...exactas, id: 'f2', name: 'Facultad de Ingeniería', shortName: 'Ingeniería' }}
        loading={false}
      />,
    );

    expect(screen.getByRole('heading', { level: 1, name: /Ingeniería/ })).toBeInTheDocument();
    await waitFor(() => expect(getFacultyLinks).toHaveBeenLastCalledWith('f2'));
    await waitFor(() => expect(screen.queryByText('SIU Guaraní')).not.toBeInTheDocument());
  });

  it('while the faculty loads shows a busy placeholder, and nothing if it never arrives', () => {
    const { rerender, container } = render(<FacultyHero faculty={null} loading />);
    expect(screen.getByTestId('faculty-hero-loading')).toHaveAttribute('aria-busy', 'true');

    rerender(<FacultyHero faculty={null} loading={false} />);
    expect(container).toBeEmptyDOMElement();
  });
});
