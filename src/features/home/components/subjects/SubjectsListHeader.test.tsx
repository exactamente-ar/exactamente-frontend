import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { AppliedFilters } from '@/features/home/types/filter';
import SubjectsListHeader from './SubjectsListHeader';

const APPLIED: AppliedFilters = {
  universityId: 'u1',
  facultyId: 'f1',
  careerId: '',
  planId: '',
  year: null,
  quadmester: 0,
  search: '',
};

function renderHeader(props: { applied?: AppliedFilters; resultCount?: number | null } = {}) {
  const onClearAll = vi.fn();
  render(
    <SubjectsListHeader
      applied={props.applied ?? APPLIED}
      resultCount={props.resultCount === undefined ? null : props.resultCount}
      onClearAll={onClearAll}
    />,
  );
  return { onClearAll };
}

describe('SubjectsListHeader', () => {
  it('is the subjects section heading and the #materias anchor', () => {
    renderHeader();

    const heading = screen.getByRole('heading', { level: 2, name: 'Materias' });
    expect(heading.closest('#materias')).not.toBeNull();
  });

  it('announces how many subjects match, politely', () => {
    renderHeader({ resultCount: 12 });

    const status = screen.getByRole('status');
    expect(status).toHaveTextContent('12 materias');
    expect(status).toHaveAttribute('aria-live', 'polite');
  });

  it('uses the singular for one subject', () => {
    renderHeader({ resultCount: 1 });

    expect(screen.getByRole('status')).toHaveTextContent(/^1 materia$/);
  });

  it('shows no number while the count is unknown, keeping the live region', () => {
    renderHeader({ resultCount: null });

    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('hides "Limpiar filtros" when only the faculty scope is applied', () => {
    renderHeader();

    expect(screen.queryByRole('button', { name: 'Limpiar filtros' })).not.toBeInTheDocument();
  });

  it.each<[string, Partial<AppliedFilters>]>([
    ['search', { search: 'álgebra' }],
    ['career', { careerId: 'c1' }],
    ['plan', { careerId: 'c1', planId: 'c1-2024' }],
    ['year', { year: 1 }],
    ['quadmester', { quadmester: 2 }],
  ])('shows "Limpiar filtros" with an active %s filter and clears them', async (_, extra) => {
    const user = userEvent.setup();
    const { onClearAll } = renderHeader({ applied: { ...APPLIED, ...extra } });

    const clear = screen.getByRole('button', { name: 'Limpiar filtros' });
    expect(clear).toHaveClass('min-h-11', 'focus-visible:outline-2');
    await user.click(clear);

    expect(onClearAll).toHaveBeenCalledTimes(1);
  });
});
