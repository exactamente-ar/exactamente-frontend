import { useEffect, useMemo, useRef, useState } from 'react';
import { getCareers, getFaculties, getUniversities } from '@/shared/services/api';
import type { University, Faculty, Career } from '@/shared/services/api';
import type { DraftFilters, FilterOption } from '@/features/home/types/filter';

const toOption = (item: { id: string; shortName: string }): FilterOption => ({
  id: item.id,
  label: item.shortName,
});

type Options = {
  /**
   * The applied career isn't one of the faculty's careers (stale URL or stored
   * choice). Same contract as the upload catalog: only called once the list
   * loaded fine, never on a failed request.
   */
  onInvalidCareer?: () => void;
};

export const useFilterOptions = (filters: DraftFilters, { onInvalidCareer }: Options = {}) => {
  const [universities, setUniversities] = useState<University[]>([]);
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [careers, setCareers] = useState<Career[]>([]);
  const [loadingUniversities, setLoadingUniversities] = useState(false);
  const [loadingFaculties, setLoadingFaculties] = useState(false);
  const [loadingCareers, setLoadingCareers] = useState(false);

  // Read when the careers arrive; changing them must not trigger another load.
  const careerIdRef = useRef(filters.careerId);
  careerIdRef.current = filters.careerId;
  const onInvalidCareerRef = useRef(onInvalidCareer);
  onInvalidCareerRef.current = onInvalidCareer;

  useEffect(() => {
    let cancelled = false;
    setLoadingUniversities(true);
    getUniversities().then((r) => {
      if (cancelled) return;
      setUniversities(r.error ? [] : r.data);
      setLoadingUniversities(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!filters.universityId) {
      setFaculties([]);
      setLoadingFaculties(false);
      return;
    }
    let cancelled = false;
    setLoadingFaculties(true);
    getFaculties({ universityId: filters.universityId }).then((r) => {
      if (cancelled) return;
      setFaculties(r.error ? [] : r.data);
      setLoadingFaculties(false);
    });
    return () => {
      cancelled = true;
    };
  }, [filters.universityId]);

  useEffect(() => {
    if (!filters.facultyId) {
      setCareers([]);
      setLoadingCareers(false);
      return;
    }
    let cancelled = false;
    setLoadingCareers(true);
    getCareers({ facultyId: filters.facultyId }).then((r) => {
      if (cancelled) return;
      setCareers(r.error === null ? r.data : []);
      setLoadingCareers(false);
      const selected = careerIdRef.current;
      if (r.error === null && selected && !r.data.some((c) => c.id === selected)) {
        onInvalidCareerRef.current?.();
      }
    });
    return () => {
      cancelled = true;
    };
  }, [filters.facultyId]);

  const universityOptions = useMemo(() => universities.map(toOption), [universities]);
  const facultyOptions = useMemo(() => faculties.map(toOption), [faculties]);
  const careerOptions = useMemo(() => careers.map(toOption), [careers]);

  return {
    faculties,
    universityOptions,
    facultyOptions,
    careerOptions,
    loadingUniversities,
    loadingFaculties,
    loadingCareers,
  };
};
