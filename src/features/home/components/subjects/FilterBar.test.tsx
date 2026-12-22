import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import type { AppliedFilters, FilterOptions } from '@/features/home/types/filter';
import { ALL_PLANS } from '@/features/home/constants/filter';
import FilterBar from './FilterBar';

const APPLIED: AppliedFilters = {
  universityId: 'u1',
  facultyId: 'f1',
  careerId: '',
  planId: '',
  year: 0,
  quadmester: 0,
  search: '',
};

const OPTIONS: FilterOptions = {
  universities: [],
  faculties: [],
  careers: [{ id: 'c1', label: 'Ing. en Sistemas' }],
  plans: [],
  years: [
    { label: 'Todos', value: 0 },
    { label: '1º', value: 1 },
  ],
  loadingUniversities: false,
  loadingFaculties: false,
  loadingCareers: false,
  loadingPlans: false,
};

function renderBar(props: Partial<ComponentProps<typeof FilterBar>> = {}) {
  const handlers = {
    commitFilter: vi.fn(),
    setSearch: vi.fn(),
  };
  render(
    <FilterBar applied={APPLIED} options={OPTIONS} scopeError={null} {...handlers} {...props} />,
  );
  return handlers;
}

describe('FilterBar — focus', () => {
  it('year and quadmester chips show a visible keyboard focus ring', () => {
    renderBar();

    const chips = screen.getAllByRole('button', { name: /^(Todos|1º|2º)$/ });
    expect(chips.length).toBeGreaterThan(0);
    for (const chip of chips) {
      expect(chip).toHaveClass('focus-visible:outline-2', 'focus-visible:outline-white');
    }
  });
});

describe('FilterBar — search', () => {
  it('labels the search with what can be found, as a search landmark', () => {
    renderBar();

    const search = screen.getByLabelText('Buscá parciales, apuntes y resúmenes de tu materia');
    expect(search.tagName).toBe('INPUT');
    expect(search).toHaveAttribute('placeholder', 'Buscar una materia');
    expect(screen.getByRole('search')).toContainElement(search);
  });

  it('types into the search', async () => {
    const user = userEvent.setup();
    const { setSearch } = renderBar();

    await user.type(screen.getByRole('textbox', { name: /Buscá parciales/ }), 'a');

    expect(setSearch).toHaveBeenCalledWith('a');
  });
});

describe('FilterBar — chips', () => {
  it('marks the selected year chip as pressed, filled; the rest are outlined', () => {
    renderBar({ applied: { ...APPLIED, year: 1 } });

    const [year] = screen.getAllByRole('button', { name: '1º' });
    const [all] = screen.getAllByRole('button', { name: 'Todos' });
    expect(year).toHaveAttribute('aria-pressed', 'true');
    expect(year).toHaveClass('bg-zinc-700', 'text-white');
    expect(all).toHaveAttribute('aria-pressed', 'false');
    expect(all).toHaveClass('border', 'bg-transparent');
  });

  it('chips are at least 44px tall on touch screens', () => {
    renderBar();

    for (const chip of screen.getAllByRole('button', { name: /^(Todos|1º|2º)$/ })) {
      expect(chip).toHaveClass('min-h-11');
    }
  });

  it('commits the chosen year', async () => {
    const user = userEvent.setup();
    const { commitFilter } = renderBar();

    await user.click(screen.getAllByRole('button', { name: '1º' })[0]);

    expect(commitFilter).toHaveBeenCalledWith('year', 1);
  });
});

describe('FilterBar — "/" shortcut', () => {
  const scrollIntoView = vi.fn();
  beforeEach(() => {
    scrollIntoView.mockClear();
    Element.prototype.scrollIntoView = scrollIntoView;
  });

  it('focuses and reveals the search when "/" is pressed outside a field', async () => {
    const user = userEvent.setup();
    renderBar();
    const search = screen.getByPlaceholderText('Buscar una materia');

    await user.keyboard('/');

    expect(search).toHaveFocus();
    expect(search).toHaveValue('');
    expect(scrollIntoView).toHaveBeenCalled();
  });

  it('prevents the default "/" (Firefox quick find)', () => {
    renderBar();

    const event = new KeyboardEvent('keydown', { key: '/', bubbles: true, cancelable: true });
    document.body.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
  });

  it('leaves "/" alone while typing in another field', async () => {
    const user = userEvent.setup();
    render(<textarea aria-label='notas' />);
    renderBar();
    const notes = screen.getByRole('textbox', { name: 'notas' });

    await user.click(notes);
    await user.keyboard('/');

    expect(notes).toHaveFocus();
    expect(notes).toHaveValue('/');
  });

  it('ignores "/" with a modifier key', () => {
    renderBar();

    const event = new KeyboardEvent('keydown', {
      key: '/',
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
    });
    document.body.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(false);
    expect(screen.getByPlaceholderText('Buscar una materia')).not.toHaveFocus();
  });

  it('exposes the shortcut and hides its visual hint from assistive tech', () => {
    renderBar();
    const search = screen.getByPlaceholderText('Buscar una materia');

    expect(search).toHaveAttribute('aria-keyshortcuts', '/');
    const hint = screen.getByText('/', { selector: 'kbd' });
    expect(hint).toHaveAttribute('aria-hidden', 'true');
  });
});

describe('FilterBar — plan select', () => {
  it('explains why the plan is disabled until a career is chosen', () => {
    renderBar();

    const plan = screen.getByRole('combobox', { name: 'Plan' });
    expect(plan).toBeDisabled();
    expect(plan).toHaveAccessibleDescription('Primero seleccioná una carrera');
  });

  it('asks for a plan once a career is chosen', () => {
    renderBar({ applied: { ...APPLIED, careerId: 'c1' } });

    const plan = screen.getByRole('combobox', { name: 'Plan' });
    expect(plan).toBeEnabled();
    expect(plan).toHaveTextContent('Seleccionar plan');
    expect(plan).not.toHaveAccessibleDescription();
  });

  it('names the career select', () => {
    renderBar();

    expect(screen.getByRole('combobox', { name: 'Carrera' })).toBeEnabled();
  });
});

describe('FilterBar — "all" options', () => {
  // cmdk, inside FilterCombobox, uses layout APIs that jsdom lacks.
  beforeEach(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    Element.prototype.scrollIntoView = () => {};
  });
  it('offers every career first, and shows it as the selection when no career is applied', async () => {
    const user = userEvent.setup();
    const { commitFilter } = renderBar({ applied: { ...APPLIED, careerId: 'c1' } });

    await user.click(screen.getByRole('combobox', { name: 'Carrera' }));
    const options = screen.getAllByRole('option');
    expect(options[0]).toHaveTextContent('Todas');
    await user.click(options[0]);

    expect(commitFilter).toHaveBeenCalledWith('careerId', '');
  });

  it('reads "Todas" on the career select when no career is applied', () => {
    renderBar();

    expect(screen.getByRole('combobox', { name: 'Carrera' })).toHaveTextContent('Todas');
  });

  it('reads "Todos" on the plan select while every career is shown', () => {
    renderBar();

    const plan = screen.getByRole('combobox', { name: 'Plan' });
    expect(plan).toHaveTextContent('Todos');
    expect(plan).toBeDisabled();
  });

  it('offers every plan of the career first', async () => {
    const user = userEvent.setup();
    const { commitFilter } = renderBar({
      applied: { ...APPLIED, careerId: 'c1', planId: 'c1-2024' },
      options: { ...OPTIONS, plans: [{ id: 'c1-2024', label: 'Plan 2024' }] },
    });

    await user.click(screen.getByRole('combobox', { name: 'Plan' }));
    const options = screen.getAllByRole('option');
    expect(options[0]).toHaveTextContent('Todos');
    await user.click(options[0]);

    expect(commitFilter).toHaveBeenCalledWith('planId', ALL_PLANS);
  });
});
