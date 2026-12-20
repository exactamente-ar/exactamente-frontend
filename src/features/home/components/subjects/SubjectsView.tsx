import { useCallback, useEffect, useMemo } from 'react';
import FilterBar from './FilterBar';
import FacultyHero from '@/features/home/components/hero/FacultyHero';
import FacultyPicker from '@/features/home/components/faculty/FacultyPicker';
import FacultyLinks from '@/features/home/components/faculty/FacultyLinks';
import ListOfSubjects from './ListOfSubjects';
import SubjectsListHeader from './SubjectsListHeader';
import { useFilterState, buildFilterSearchParams } from '@/features/home/hooks/useFilterState';
import { useFilterOptions } from '@/features/home/hooks/useFilterOptions';
import { useResolvedDefaultScope } from '@/features/home/hooks/useResolvedDefaultScope';
import { useSubjects } from '@/features/home/hooks/useSubjects';
import { useYearFilter } from '@/features/home/hooks/useYearFilter';
import { publishCurrentFaculty } from '@/features/home/utils/currentFaculty';
import type { FilterOptions } from '@/features/home/types/filter';
import { DEFAULT_PLAN_YEAR } from '@/features/home/constants/filter';

/**
 * The home: the faculty hero with the search and filters inside it, then the
 * subjects (count, "Limpiar filtros" and the list) and the faculty links.
 */
function SubjectsView() {
  const { defaultScope, scopeError, scopeReady } = useResolvedDefaultScope();
  const filterState = useFilterState(defaultScope);

  const { universityId, facultyId, careerId, planId, year, quadmester } = filterState.applied;
  const filtersForOptions = useMemo(
    () => ({ universityId, facultyId, careerId, planId, year, quadmester }),
    [universityId, facultyId, careerId, planId, year, quadmester],
  );

  const { commitFilter } = filterState;
  const resetCareer = useCallback(() => commitFilter('careerId', ''), [commitFilter]);

  const {
    faculties,
    universityOptions,
    facultyOptions,
    careerOptions,
    loadingUniversities,
    loadingFaculties,
    loadingCareers,
  } = useFilterOptions(filtersForOptions, { onInvalidCareer: resetCareer });

  const { filteredSubjects, loading, showMore, hasMore, total, planOptions } = useSubjects(
    filterState.applied,
    scopeReady,
  );

  const resetYear = useCallback(() => commitFilter('year', 0), [commitFilter]);
  const yearOptions = useYearFilter({ facultyId, careerId, planId, year }, scopeReady, resetYear);

  // Pick the plan when there is only one, or the default one when none (or a
  // plan the career no longer has, e.g. a stale stored choice) is applied.
  useEffect(() => {
    if (loading || planOptions.length === 0) return;
    const current = filterState.applied.planId;
    if (current && planOptions.some((p) => p.id === current)) return;
    const next =
      planOptions.length === 1
        ? planOptions[0]
        : planOptions.find((p) => p.id.match(/\d+$/)?.[0] === String(DEFAULT_PLAN_YEAR));
    const nextId = next?.id ?? '';
    if (nextId !== current) commitFilter('planId', nextId);
  }, [planOptions, loading]);

  const currentFaculty = useMemo(
    () => faculties.find((f) => f.id === facultyId) ?? null,
    [faculties, facultyId],
  );

  // The header chip lives in another island: it reads the faculty from here.
  useEffect(() => {
    publishCurrentFaculty(currentFaculty);
  }, [currentFaculty]);
  useEffect(() => () => publishCurrentFaculty(null), []);

  // The picker already stored the choice. A new faculty resets career, plan
  // and year (useFilterState cascades them). Re-confirming the applied one
  // keeps the rest of the scope (e.g. the default career).
  const handleFacultyPicked = useCallback(
    (id: string) => {
      if (id !== facultyId) commitFilter('facultyId', id);
    },
    [commitFilter, facultyId],
  );

  const homeQuery = useMemo(
    () => buildFilterSearchParams(filterState.applied).toString(),
    [filterState.applied],
  );

  const options = useMemo<FilterOptions>(
    () => ({
      universities: universityOptions,
      faculties: facultyOptions,
      careers: careerOptions,
      plans: planOptions,
      years: yearOptions,
      loadingUniversities,
      loadingFaculties,
      loadingCareers,
      loadingPlans: loading,
    }),
    [
      universityOptions,
      facultyOptions,
      careerOptions,
      planOptions,
      yearOptions,
      loadingUniversities,
      loadingFaculties,
      loadingCareers,
      loading,
    ],
  );

  return (
    <>
      <FacultyPicker
        universityId={universityId}
        faculties={faculties}
        currentFacultyId={facultyId}
        onSelect={handleFacultyPicked}
      />
      <FacultyHero
        faculty={currentFaculty}
        loading={
          !scopeError &&
          (!scopeReady || loadingFaculties || (Boolean(universityId) && faculties.length === 0))
        }
      >
        <FilterBar
          applied={filterState.applied}
          commitFilter={filterState.commitFilter}
          setSearch={filterState.setSearch}
          options={options}
          scopeError={scopeError}
        />
      </FacultyHero>
      <SubjectsListHeader
        applied={filterState.applied}
        resultCount={total}
        onClearAll={filterState.clearAll}
      />
      <ListOfSubjects
        subjects={filteredSubjects}
        onClearAll={filterState.clearAll}
        hasMore={hasMore}
        showMore={showMore}
        loading={loading}
        activeCareerId={filterState.applied.careerId}
        homeQuery={homeQuery}
      />
      <FacultyLinks faculty={currentFaculty} />
    </>
  );
}

export default SubjectsView;
