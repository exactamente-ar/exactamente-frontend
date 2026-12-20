import { useCallback, useEffect, useMemo, type ReactNode } from 'react';
import FilterBar from './FilterBar';
import FacultyHero from '@/features/home/components/hero/FacultyHero';
import FacultyPicker from '@/features/home/components/faculty/FacultyPicker';
import ListOfSubjects from './ListOfSubjects';
import { useFilterState, buildFilterSearchParams } from '@/features/home/hooks/useFilterState';
import { useFilterOptions } from '@/features/home/hooks/useFilterOptions';
import { useResolvedDefaultScope } from '@/features/home/hooks/useResolvedDefaultScope';
import { useSubjects } from '@/features/home/hooks/useSubjects';
import { useYearFilter } from '@/features/home/hooks/useYearFilter';
import { publishCurrentFaculty } from '@/features/home/utils/currentFaculty';
import type { FilterOptions } from '@/features/home/types/filter';
import { DEFAULT_PLAN_YEAR } from '@/features/home/constants/filter';

type Props = {
  /** Section content from the page (heading, sponsors), shown between the hero and the filters. */
  children?: ReactNode;
};

function SubjectsView({ children }: Props) {
  const { defaultScope, scopeError, scopeReady } = useResolvedDefaultScope();
  const filterState = useFilterState(defaultScope);

  const { universityId, facultyId, careerId, planId, year, quadmester } = filterState.applied;
  const filtersForOptions = useMemo(
    () => ({ universityId, facultyId, careerId, planId, year, quadmester }),
    [universityId, facultyId, careerId, planId, year, quadmester],
  );

  const {
    faculties,
    universityOptions,
    facultyOptions,
    careerOptions,
    loadingUniversities,
    loadingFaculties,
    loadingCareers,
  } = useFilterOptions(filtersForOptions);

  const { filteredSubjects, loading, showMore, hasMore, total, planOptions } = useSubjects(
    filterState.applied,
    scopeReady,
  );

  const { commitFilter } = filterState;
  const resetYear = useCallback(() => commitFilter('year', 0), [commitFilter]);
  const yearOptions = useYearFilter({ facultyId, careerId, planId, year }, scopeReady, resetYear);

  useEffect(() => {
    if (planOptions.length === 1 && filterState.applied.planId !== planOptions[0].id) {
      filterState.commitFilter('planId', planOptions[0].id);
      return;
    }
    if (planOptions.length > 1 && !filterState.applied.planId) {
      const defaultPlan = planOptions.find(
        (p) => p.id.match(/\d+$/)?.[0] === String(DEFAULT_PLAN_YEAR),
      );
      if (defaultPlan) filterState.commitFilter('planId', defaultPlan.id);
    }
  }, [planOptions]);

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
      />
      {children}
      <FilterBar
        applied={filterState.applied}
        commitFilter={filterState.commitFilter}
        setSearch={filterState.setSearch}
        clearAll={filterState.clearAll}
        options={options}
        scopeError={scopeError}
        resultCount={total}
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
    </>
  );
}

export default SubjectsView;
