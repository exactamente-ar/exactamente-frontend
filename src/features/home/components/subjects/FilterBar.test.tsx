import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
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
