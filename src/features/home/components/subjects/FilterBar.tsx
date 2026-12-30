import React, { useCallback, useEffect, useId, useMemo, useRef } from 'react';
import FilterCombobox from '@/shared/components/FilterCombobox';
import type { PropsFilterBar } from '@/features/home/types/filter';
import { ALL_PLANS, QUADMESTERS_FILTER } from '@/features/home/constants/filter';

/** True when a keystroke would type into (or act on) a field, not the page. */
function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  return ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

/**
 * "/" focuses the search, like GitHub or MDN. Skipped while typing in a field,
 * with modifiers (they belong to the browser or the OS) and inside dialogs,
 * which keep focus to themselves.
 */
function useSlashToFocus(ref: React.RefObject<HTMLInputElement | null>) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.defaultPrevented) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (isEditableTarget(event.target)) return;
      if (event.target instanceof Element && event.target.closest('[role="dialog"]')) return;
      const input = ref.current;
      if (!input) return;
      event.preventDefault();
      input.focus({ preventScroll: true });
      input.scrollIntoView({ block: 'center', behavior: 'smooth' });
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [ref]);
}

// The plans depend on the career: say so instead of a bare disabled select.
const PLAN_NEEDS_CAREER = 'Primero seleccioná una carrera';

function FilterGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    // On phones the label goes on top, so long career names get the full width.
    <div className='flex max-w-full min-w-0 flex-col items-start gap-1.5 sm:flex-row sm:items-center sm:gap-2.5'>
      <span className='text-sm whitespace-nowrap text-zinc-400'>{label}</span>
      <div className='min-w-0'>{children}</div>
    </div>
  );
}

// "No career" and "every plan" are choices too, listed first.
const ALL_CAREERS_OPTION = { id: '', label: 'Todas' };
const ALL_PLANS_OPTION = { id: ALL_PLANS, label: 'Todos' };

// The select works with string ids; "" stands for every year (`null`).
const toYearId = (year: number | null) => (year === null ? '' : String(year));
const QUADMESTER_OPTIONS = QUADMESTERS_FILTER.map((q) => ({
  id: String(q.value),
  label: q.label,
}));

const SEARCH_LABEL = 'Buscá parciales, apuntes y resúmenes de tu materia';

/**
 * The subject search and the scope filters. It has no card of its own: the
 * home places it inside the faculty hero, right under the name.
 */
const FilterBar: React.FC<PropsFilterBar> = ({
  applied,
  commitFilter,
  setSearch,
  options,
  scopeError,
}) => {
  const filtersDisabled = Boolean(scopeError) || !applied.facultyId;
  const searchId = useId();

  const careerOptions = useMemo(
    () => (options.careers.length > 0 ? [ALL_CAREERS_OPTION, ...options.careers] : []),
    [options.careers],
  );
  // Every career shown means every plan too: the plan reads "Todos", disabled.
  const planOptions = useMemo(
    () =>
      !applied.careerId
        ? [ALL_PLANS_OPTION]
        : options.plans.length > 0
          ? [ALL_PLANS_OPTION, ...options.plans]
          : [],
    [applied.careerId, options.plans],
  );

  const yearOptions = useMemo(
    () => options.years.map((y) => ({ id: toYearId(y.value), label: y.label })),
    [options.years],
  );

  const searchRef = useRef<HTMLInputElement>(null);
  useSlashToFocus(searchRef);

  const handleSearchChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => setSearch(e.target.value),
    [setSearch],
  );

  const handleCareerChange = useCallback(
    (id: string) => commitFilter('careerId', id),
    [commitFilter],
  );
  const handlePlanChange = useCallback((id: string) => commitFilter('planId', id), [commitFilter]);
  const handleYearChange = useCallback(
    (id: string) => commitFilter('year', id === '' ? null : Number(id)),
    [commitFilter],
  );
  const handleQuadmesterChange = useCallback(
    (id: string) => commitFilter('quadmester', Number(id)),
    [commitFilter],
  );

  return (
    <div role='search' className='flex w-full flex-col gap-3'>
      <label htmlFor={searchId} className='text-base text-zinc-300 md:text-[17px]'>
        {SEARCH_LABEL}
      </label>
      <div className='flex min-h-14 items-center gap-3 search-gradient-border search-gradient-border-thick rounded-2xl bg-white/[0.08] px-4'>
        <svg aria-hidden='true' width='20' height='20' viewBox='0 0 24 24' className='shrink-0'>
          <path
            className='stroke-zinc-400'
            fill='none'
            strokeLinecap='round'
            strokeLinejoin='round'
            strokeWidth='2'
            d='m21 21l-4.343-4.343m0 0A8 8 0 1 0 5.343 5.343a8 8 0 0 0 11.314 11.314'
          />
        </svg>
        <input
          id={searchId}
          ref={searchRef}
          type='text'
          placeholder='Buscar una materia'
          aria-keyshortcuts='/'
          value={applied.search}
          onChange={handleSearchChange}
          className='w-full min-w-0 bg-transparent py-3 text-base font-medium text-foreground placeholder-zinc-400 focus:outline-none'
        />
        {/* Only for a keyboard and mouse: touch screens have no "/" key at hand. */}
        <kbd
          aria-hidden='true'
          className='hidden shrink-0 items-center justify-center rounded-md border border-white/20 px-1.5 font-sans text-xs text-zinc-400 md:pointer-fine:inline-flex'
        >
          /
        </kbd>
      </div>

      <div className='mt-1 flex flex-wrap items-center gap-x-7 gap-y-3'>
        <FilterGroup label='Carrera'>
          <FilterCombobox
            variant='pill'
            options={careerOptions}
            value={applied.careerId}
            onChange={handleCareerChange}
            placeholder='Seleccionar carrera'
            label='Carrera'
            disabled={filtersDisabled}
            isLoading={options.loadingCareers}
          />
        </FilterGroup>

        <FilterGroup label='Plan'>
          <FilterCombobox
            variant='pill'
            compact
            options={planOptions}
            value={applied.careerId ? applied.planId : ALL_PLANS}
            onChange={handlePlanChange}
            placeholder='Seleccionar plan'
            label='Plan'
            description={applied.careerId ? undefined : PLAN_NEEDS_CAREER}
            disabled={filtersDisabled || !applied.careerId}
            isLoading={options.loadingPlans}
          />
        </FilterGroup>

        <FilterGroup label='Año'>
          <FilterCombobox
            variant='pill'
            compact
            options={yearOptions}
            value={toYearId(applied.year)}
            onChange={handleYearChange}
            placeholder='Seleccionar año'
            label='Año'
            disabled={filtersDisabled}
          />
        </FilterGroup>

        <FilterGroup label='Cuatrimestre'>
          <FilterCombobox
            variant='pill'
            compact
            options={QUADMESTER_OPTIONS}
            value={String(applied.quadmester)}
            onChange={handleQuadmesterChange}
            placeholder='Seleccionar cuatrimestre'
            label='Cuatrimestre'
            disabled={filtersDisabled}
          />
        </FilterGroup>
      </div>

      {scopeError && (
        <p className='text-sm text-red-400' role='alert'>
          {scopeError}
        </p>
      )}
    </div>
  );
};

export default React.memo(FilterBar);
