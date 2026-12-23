import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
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

const links = (prefix: string, count: number) =>
  Array.from({ length: count }, (_, i) => ({
    id: `${prefix}${i + 1}`,
    label: `${prefix} ${i + 1}`,
    url: `https://${prefix.toLowerCase()}${i + 1}.test`,
  }));

const sections = [
  { id: 's1', name: 'Sitios de la facultad', links: links('Sitio', 6) },
  { id: 's2', name: 'Ingreso', links: links('Ingreso', 2) },
];

/** Viewport at or above `md` (768px) when `desktop`, below it otherwise. */
function setViewport(desktop: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: desktop && query === '(min-width: 768px)',
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

beforeEach(() => {
  vi.clearAllMocks();
  setViewport(true);
  vi.mocked(getFacultyLinks).mockResolvedValue(ok(sections));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const findCard = async (name: string) =>
  (await screen.findByRole('heading', { level: 3, name })).closest('article')!;

describe('FacultyLinks', () => {
  it('titles the block with the faculty short name, with a subtitle', async () => {
    render(<FacultyLinks faculty={exactas} />);

    const region = await screen.findByRole('region', { name: 'Links de Exactas' });
    const heading = within(region).getByRole('heading', { level: 2 });
    expect(heading).toHaveTextContent('Links de Exactas');
    // Same look as the "Con el apoyo de" section title: the faculty in gradient.
    expect(within(heading).getByText('Exactas')).toHaveClass('gradient-text');
    expect(
      within(region).getByText('Sitios, trámites y grupos que usan los estudiantes.'),
    ).toBeInTheDocument();
  });

  it('falls back to the full name when the faculty has no short name', async () => {
    render(<FacultyLinks faculty={{ ...exactas, shortName: '' }} />);

    expect(
      await screen.findByRole('region', { name: 'Links de Facultad de Ciencias Exactas' }),
    ).toBeInTheDocument();
  });

  it('shows each section as a card titled with its name', async () => {
    render(<FacultyLinks faculty={exactas} />);

    const region = await screen.findByRole('region', { name: 'Links de Exactas' });
    const titles = within(region).getAllByRole('heading', { level: 3 });
    expect(titles.map((title) => title.textContent)).toEqual(['Sitios de la facultad', 'Ingreso']);
    expect(getFacultyLinks).toHaveBeenCalledWith('f1');
  });

  it('links open in a new tab and say so to screen readers', async () => {
    render(<FacultyLinks faculty={exactas} />);

    const card = await findCard('Ingreso');
    const link = within(card).getByRole('link', { name: 'Ingreso 1 (pestaña nueva)' });
    expect(link).toHaveAttribute('href', 'https://ingreso1.test');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(link).toHaveClass('min-h-11', 'focus-visible:outline-2');
  });

  it('shows each link with its preview image and the site it goes to', async () => {
    render(<FacultyLinks faculty={exactas} />);

    const card = await findCard('Ingreso');
    const link = within(card).getByRole('link', { name: 'Ingreso 1 (pestaña nueva)' });
    expect(link).toHaveTextContent('ingreso1.test');
    expect(link.querySelector('img')).toHaveAttribute(
      'src',
      '/api/link-preview?faculty=f1&link=Ingreso1',
    );
  });

  it('keeps the icon of the link type when there is no preview image', async () => {
    render(<FacultyLinks faculty={exactas} />);
    const card = await findCard('Ingreso');
    const link = within(card).getByRole('link', { name: 'Ingreso 1 (pestaña nueva)' });

    fireEvent.error(link.querySelector('img')!);

    expect(link.querySelector('img')).toBeNull();
    expect(link.querySelector('[data-kind="web"] svg')).not.toBeNull();
  });

  it('keeps the glow decorative and draws no icon behind the card', async () => {
    render(<FacultyLinks faculty={exactas} />);

    const card = await findCard('Sitios de la facultad');
    const decorations = card.querySelectorAll(':scope > [aria-hidden="true"]');
    expect(decorations).toHaveLength(2);
    expect(card.querySelector(':scope > [aria-hidden="true"] svg')).toBeNull();
  });

  it('shows the first four links on md and up, and expands the rest in place', async () => {
    const user = userEvent.setup();
    render(<FacultyLinks faculty={exactas} />);
    const card = await findCard('Sitios de la facultad');

    expect(within(card).getAllByRole('link')).toHaveLength(4);
    const toggle = within(card).getByRole('button', { name: 'Ver 2 más' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');

    await user.click(toggle);
    expect(within(card).getAllByRole('link')).toHaveLength(6);
    expect(toggle).toHaveTextContent('Ver menos');
    expect(toggle).toHaveAttribute('aria-expanded', 'true');

    await user.click(toggle);
    expect(within(card).getAllByRole('link')).toHaveLength(4);
    expect(toggle).toHaveTextContent('Ver 2 más');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  it('shows the first three links on mobile', async () => {
    setViewport(false);
    render(<FacultyLinks faculty={exactas} />);
    const card = await findCard('Sitios de la facultad');

    expect(within(card).getAllByRole('link')).toHaveLength(3);
    expect(within(card).getByRole('button', { name: 'Ver 3 más' })).toBeInTheDocument();
  });

  it('has no toggle when every link already fits', async () => {
    render(<FacultyLinks faculty={exactas} />);
    const card = await findCard('Ingreso');

    expect(within(card).getAllByRole('link')).toHaveLength(2);
    expect(within(card).queryByRole('button')).not.toBeInTheDocument();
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
    await findCard('Ingreso');

    vi.mocked(getFacultyLinks).mockResolvedValue(ok([]));
    rerender(<FacultyLinks faculty={{ ...exactas, id: 'f2', shortName: 'Ingeniería' }} />);

    await waitFor(() => expect(getFacultyLinks).toHaveBeenLastCalledWith('f2'));
    await waitFor(() =>
      expect(screen.queryByRole('heading', { name: 'Ingreso' })).not.toBeInTheDocument(),
    );
  });
});

// Masonry built from flex columns, not CSS `columns`: WebKit stacked every
// card in one column and some Chromium builds skipped the decorative layers.
describe('FacultyLinks columns', () => {
  const three = [...sections, { id: 's3', name: 'Cursada', links: links('Cursada', 3) }];

  function matching(...queries: string[]) {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: queries.includes(query),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
  }

  it.each([
    ['desktop', ['(min-width: 768px)', '(min-width: 1024px)'], 3],
    ['tablet', ['(min-width: 640px)', '(min-width: 768px)'], 2],
    ['mobile', [], 1],
  ])('splits the cards into the columns that fit on %s', async (_, queries, count) => {
    matching(...queries);
    vi.mocked(getFacultyLinks).mockResolvedValue(ok(three));
    render(<FacultyLinks faculty={exactas} />);

    await findCard('Cursada');
    const columns = screen.getAllByTestId('faculty-links-column');
    expect(columns).toHaveLength(count);
    expect(columns.flatMap((c) => within(c).queryAllByRole('article'))).toHaveLength(3);
  });
});
