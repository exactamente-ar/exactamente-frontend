import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import type { AppliedFilters, FilterOptions } from '@/features/home/types/filter';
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
    clearAll: vi.fn(),
  };
  render(
    <FilterBar
      applied={APPLIED}
      options={OPTIONS}
      scopeError={null}
      resultCount={null}
      {...handlers}
      {...props}
    />,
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

describe('FilterBar — result count', () => {
  it('announces how many subjects match, politely', () => {
    renderBar({ resultCount: 12 });

    const status = screen.getByRole('status');
    expect(status).toHaveTextContent('12 materias');
    expect(status).toHaveAttribute('aria-live', 'polite');
  });

  it('uses the singular for one subject', () => {
    renderBar({ resultCount: 1 });

    expect(screen.getByRole('status')).toHaveTextContent(/^1 materia$/);
  });

  it('shows no number while the count is unknown, keeping the live region', () => {
    renderBar({ resultCount: null });

    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });
});

describe('FilterBar — "Limpiar filtros"', () => {
  it('is hidden when only the faculty scope is applied', () => {
    renderBar();

    expect(screen.queryByRole('button', { name: 'Limpiar filtros' })).not.toBeInTheDocument();
  });

  it.each<[string, Partial<AppliedFilters>]>([
    ['search', { search: 'álgebra' }],
    ['career', { careerId: 'c1' }],
    ['plan', { careerId: 'c1', planId: 'c1-2024' }],
    ['year', { year: 1 }],
    ['quadmester', { quadmester: 2 }],
  ])('shows up with an active %s filter and clears them', async (_, extra) => {
    const user = userEvent.setup();
    const { clearAll } = renderBar({ applied: { ...APPLIED, ...extra } });

    await user.click(screen.getByRole('button', { name: 'Limpiar filtros' }));

    expect(clearAll).toHaveBeenCalledTimes(1);
  });
});
