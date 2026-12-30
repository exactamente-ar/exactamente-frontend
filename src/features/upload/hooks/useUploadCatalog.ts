import { INGRESO_YEAR } from '@/shared/utils/ingreso';
import { useEffect, useRef, useState } from 'react';
import { getCareerPlans, getCareers, getFaculties, getSubjects } from '@/shared/services/api';
import { DEFAULT_PLAN_YEAR } from '@/features/home/constants/filter';
import { splitFacultyName } from '@/features/home/utils/facultyName';
import type { Subject } from '@/features/home/types/subjects';

type Option = { value: string; label: string };
type SubjectOption = Option & { isIngreso: boolean };

export type UploadCatalogParams = {
  universityId: string;
  facultyId: string;
  careerId: string;
  planId: string;
  /** Se llama cuando la carrera tiene un plan obvio y todavía no hay uno elegido. */
  onAutoSelectPlan: (planId: string) => void;
  /**
   * Se llama cuando la carrera elegida no está entre las de la facultad elegida
   * (p. ej. un link viejo sin facultad, o un borrador sin ella).
   */
  onInvalidCareer: () => void;
};

/**
 * Opciones de la cascada facultad → carrera → plan → materia del upload.
 * Cada nivel se recarga cuando cambia el de arriba, y una respuesta tardía de
 * una selección anterior se descarta.
 */
export function useUploadCatalog({
  universityId,
  facultyId,
  careerId,
  planId,
  onAutoSelectPlan,
  onInvalidCareer,
}: UploadCatalogParams) {
  const [faculties, setFaculties] = useState<Option[]>([]);
  const [careers, setCareers] = useState<Option[]>([]);
  const [plans, setPlans] = useState<Option[]>([]);
  const [allSubjects, setAllSubjects] = useState<Subject[]>([]);
  const [subjects, setSubjects] = useState<SubjectOption[]>([]);

  // Los valores que se leen al resolver los planes no tienen que disparar otra carga.
  const planIdRef = useRef(planId);
  planIdRef.current = planId;
  const onAutoSelectPlanRef = useRef(onAutoSelectPlan);
  onAutoSelectPlanRef.current = onAutoSelectPlan;
  const careerIdRef = useRef(careerId);
  careerIdRef.current = careerId;
  const onInvalidCareerRef = useRef(onInvalidCareer);
  onInvalidCareerRef.current = onInvalidCareer;

  useEffect(() => {
    if (!universityId) {
      setFaculties([]);
      return;
    }
    let cancelled = false;
    getFaculties({ universityId }).then((r) => {
      if (cancelled) return;
      // The field is labelled "Facultad": "Facultad de" would repeat on every option.
      setFaculties(
        r.error === null
          ? r.data.map((f) => ({ value: f.id, label: splitFacultyName(f.name).title }))
          : [],
      );
    });
    return () => {
      cancelled = true;
    };
  }, [universityId]);

  useEffect(() => {
    setCareers([]);
    if (!facultyId) return;
    let cancelled = false;
    getCareers({ facultyId }).then((r) => {
      if (cancelled) return;
      if (r.error !== null) {
        // Sin la lista no se puede saber si la carrera es válida: no se toca.
        setCareers([]);
        return;
      }
      setCareers(r.data.map((c) => ({ value: c.id, label: c.name })));
      const selected = careerIdRef.current;
      if (selected && !r.data.some((c) => c.id === selected)) onInvalidCareerRef.current();
    });
    return () => {
      cancelled = true;
    };
  }, [facultyId]);

  useEffect(() => {
    setPlans([]);
    setAllSubjects([]);
    if (!careerId) return;
    let cancelled = false;
    getCareerPlans(careerId).then((r) => {
      if (cancelled || r.error !== null) return;
      setPlans(r.data.map((p) => ({ value: p.id, label: p.name })));
      if (planIdRef.current) return;
      const autoPlan =
        r.data.length === 1 ? r.data[0] : r.data.find((p) => p.year === DEFAULT_PLAN_YEAR);
      if (autoPlan) onAutoSelectPlanRef.current(autoPlan.id);
    });
    getSubjects({ careerId }).then((r) => {
      if (cancelled) return;
      setAllSubjects(r.error === null ? r.data : []);
    });
    return () => {
      cancelled = true;
    };
  }, [careerId]);

  useEffect(() => {
    if (!planId) {
      setSubjects([]);
      return;
    }
    setSubjects(
      allSubjects
        .filter((s) => s.careers.some((c) => c.planId === planId))
        .map((s) => ({ value: s.id, label: s.title, isIngreso: s.year === INGRESO_YEAR })),
    );
  }, [planId, allSubjects]);

  return { faculties, careers, plans, subjects };
}
