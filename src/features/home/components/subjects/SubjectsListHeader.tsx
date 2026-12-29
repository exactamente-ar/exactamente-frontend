import { memo } from 'react';
import { RotateCcw } from 'lucide-react';
import type { AppliedFilters } from '@/features/home/types/filter';

type Props = {
  applied: AppliedFilters;
  /** Subjects matching the filters; null while unknown (loading or failed). */
  resultCount: number | null;
  onClearAll: () => void;
};

function formatSubjectCount(count: number): string {
  return `${count} ${count === 1 ? 'materia' : 'materias'}`;
}

/** Anything narrower than the faculty scope, which "Limpiar filtros" keeps. */
function hasActiveFilters(applied: AppliedFilters): boolean {
  return Boolean(
    applied.careerId ||
    applied.planId ||
    applied.year !== null ||
    applied.quadmester !== 0 ||
    applied.search,
  );
}

/**
 * The row right above the subjects list: how many match (it reads as the
 * section heading) and "Limpiar filtros" when there is something to clear.
 * It is also the `#materias` anchor.
 */
function SubjectsListHeader({ applied, resultCount, onClearAll }: Props) {
  return (
    <div
      id='materias'
      className='mb-4 flex min-h-11 scroll-mt-28 flex-wrap items-center justify-between gap-x-4 gap-y-1'
    >
      {/* The visible count is the heading people read; the h2 keeps the outline. */}
      <h2 className='sr-only'>Materias</h2>
      {/* Always mounted: a live region only announces changes, not its first content. */}
      <p role='status' aria-live='polite' className='text-lg font-semibold text-foreground'>
        {resultCount === null ? '' : formatSubjectCount(resultCount)}
      </p>
      {hasActiveFilters(applied) && (
        <button
          type='button'
          onClick={onClearAll}
          className='flex min-h-11 cursor-pointer items-center gap-1.5 rounded px-1 text-sm text-zinc-300 underline underline-offset-4 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'
        >
          <RotateCcw aria-hidden='true' size={13} />
          Limpiar filtros
        </button>
      )}
    </div>
  );
}

export default memo(SubjectsListHeader);
