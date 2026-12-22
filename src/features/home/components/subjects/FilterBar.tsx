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
    // On phones the label goes on top, so a row of six year chips fits at 360px.
    <div className='flex max-w-full min-w-0 flex-col items-start gap-1.5 sm:flex-row sm:items-center sm:gap-2.5'>
      <span className='text-sm whitespace-nowrap text-zinc-400'>{label}</span>
      <div className='min-w-0'>{children}</div>
    </div>
  );
}

const PillToggleGroup = React.memo(function PillToggleGroup({
  label,
  options,
  value,
  disabled,
  onChange,
}: {
  label: string;
  options: { label: string; value: number }[];
  value: number;
  disabled: boolean;
  onChange: (v: number) => void;
}) {
  return (
    <FilterGroup label={label}>
      <div className='flex flex-wrap gap-1 sm:gap-1.5'>
        {options.map((opt) => {
          const active = value === opt.value;
          return (
            <button
              key={opt.value}
              type='button'
              aria-pressed={active}
              disabled={disabled || undefined}
              onClick={() => onChange(opt.value)}
              className={`min-h-11 min-w-11 cursor-pointer rounded-full border px-3 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:pointer-events-none disabled:opacity-40 md:min-h-9 md:min-w-10 ${
                active
                  ? 'border-zinc-600 bg-zinc-700 text-white'
                  : 'border-zinc-600 bg-transparent text-zinc-400 hover:border-zinc-500 hover:text-zinc-300'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </FilterGroup>
  );
});

// "No career" and "every plan" are choices too, listed first.
const ALL_CAREERS_OPTION = { id: '', label: 'Todas' };
const ALL_PLANS_OPTION = { id: ALL_PLANS, label: 'Todos' };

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
  const handleYearChange = useCallback((v: number) => commitFilter('year', v), [commitFilter]);
  const handleQuadmesterChange = useCallback(
    (v: number) => commitFilter('quadmester', v),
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

        <PillToggleGroup
          label='Año'
          options={options.years}
          value={applied.year}
          disabled={filtersDisabled}
          onChange={handleYearChange}
        />

        <PillToggleGroup
          label='Cuatrimestre'
          options={QUADMESTERS_FILTER}
          value={applied.quadmester}
          disabled={filtersDisabled}
          onChange={handleQuadmesterChange}
        />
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
