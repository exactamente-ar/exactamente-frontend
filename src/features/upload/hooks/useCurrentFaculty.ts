import { useEffect, useState } from 'react';
import { useResolvedDefaultScope } from '@/features/home/hooks/useResolvedDefaultScope';
import {
  readStoredFaculty,
  subscribeStoredFaculty,
  type StoredFaculty,
} from '@/features/home/utils/storedFaculty';

/**
 * Facultad "actual" del usuario: la que eligió en la home si la hay, si no la
 * de arranque. `null` mientras el scope por defecto no se resolvió.
 */
export function useCurrentFaculty(): StoredFaculty | null {
  const { defaultScope } = useResolvedDefaultScope();
  const [stored, setStored] = useState(readStoredFaculty);
  // The header can change the faculty while this page is open.
  useEffect(() => subscribeStoredFaculty(() => setStored(readStoredFaculty())), []);

  if (stored) return stored;
  if (!defaultScope) return null;
  return { universityId: defaultScope.universityId, facultyId: defaultScope.facultyId };
}
