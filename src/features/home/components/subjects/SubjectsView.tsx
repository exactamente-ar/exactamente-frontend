import { useCallback, useEffect, useMemo } from 'react';
import FilterBar from './FilterBar';
import FacultySelector from './FacultySelector';
import FacultyPicker from '@/features/home/components/faculty/FacultyPicker';
import ListOfSubjects from './ListOfSubjects';
import { useFilterState, buildFilterSearchParams } from '@/features/home/hooks/useFilterState';
import { useFilterOptions } from '@/features/home/hooks/useFilterOptions';
import { useResolvedDefaultScope } from '@/features/home/hooks/useResolvedDefaultScope';
import { useSubjects } from '@/features/home/hooks/useSubjects';
import { useYearFilter } from '@/features/home/hooks/useYearFilter';
import { writeStoredFaculty } from '@/features/home/utils/storedFaculty';
import type { FilterOptions } from '@/features/home/types/filter';
import { DEFAULT_PLAN_YEAR } from '@/features/home/constants/filter';

function SubjectsView() {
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

  const { filteredSubjects, loading, showMore, hasMore, planOptions } = useSubjects(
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

  // Solo se persiste la facultad que el usuario elige a mano (no la de arranque),
  // así el que nunca cambió de facultad conserva su carrera por defecto al volver.
  const handleFacultyChange = useCallback(
    (id: string) => {
      commitFilter('facultyId', id);
      if (id) writeStoredFaculty({ universityId, facultyId: id });
    },
    [commitFilter, universityId],
  );

  // The picker already stored the choice. Re-confirming the applied faculty
  // keeps the rest of the scope (e.g. the default career) instead of resetting it.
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
      <FacultySelector
        options={options.faculties}
        value={facultyId}
        onChange={handleFacultyChange}
        loading={options.loadingFaculties}
      />
      <FilterBar
        applied={filterState.applied}
        commitFilter={filterState.commitFilter}
        setSearch={filterState.setSearch}
        clearAll={filterState.clearAll}
        options={options}
        scopeError={scopeError}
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
