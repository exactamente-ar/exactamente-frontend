export const STORED_CAREERS_KEY = 'exactamente:careerByFaculty:v1';

export type StoredCareer = {
  careerId: string;
  /** Empty when no plan was chosen. */
  planId: string;
};

type StoredCareers = Record<string, StoredCareer>;

/**
 * Career and plan the user last chose in each faculty, so coming back lands on
 * them. Keyed by faculty: a career only makes sense inside its own faculty.
 * Same convenience rule as `storedFaculty`: if `localStorage` fails, the home
 * works without it.
 */
function readAll(): StoredCareers {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORED_CAREERS_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const careers: StoredCareers = {};
    for (const [facultyId, entry] of Object.entries(parsed)) {
      if (!entry || typeof entry !== 'object') continue;
      const { careerId, planId } = entry as Record<string, unknown>;
      if (typeof careerId !== 'string' || !careerId) continue;
      careers[facultyId] = { careerId, planId: typeof planId === 'string' ? planId : '' };
    }
    return careers;
  } catch {
    return {};
  }
}

export function readStoredCareer(facultyId: string): StoredCareer | null {
  if (!facultyId) return null;
  return readAll()[facultyId] ?? null;
}

/** Saves the faculty's choice; without a career, forgets it. */
export function writeStoredCareer(facultyId: string, career: StoredCareer): void {
  if (typeof window === 'undefined' || !facultyId) return;
  const careers = readAll();
  if (career.careerId) {
    careers[facultyId] = { careerId: career.careerId, planId: career.planId };
  } else if (facultyId in careers) {
    delete careers[facultyId];
  } else {
    return;
  }
  try {
    window.localStorage.setItem(STORED_CAREERS_KEY, JSON.stringify(careers));
  } catch {
    // Quota full or private mode: the choice just isn't persisted.
  }
}
