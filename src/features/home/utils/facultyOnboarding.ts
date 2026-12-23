import type { StoredFaculty } from '@/features/home/utils/storedFaculty';

type OnboardingContext = {
  storedFaculty: StoredFaculty | null;
  pathname: string;
  search: string;
};

/**
 * The faculty onboarding is a first-visit step on the home only. It stays out
 * of the way when the faculty is already known: chosen before (stored), or
 * given by a shared link (`?university=` / `?faculty=`).
 */
export function shouldShowFacultyOnboarding({
  storedFaculty,
  pathname,
  search,
}: OnboardingContext): boolean {
  if (pathname !== '/') return false;
  if (storedFaculty) return false;
  const params = new URLSearchParams(search);
  return !params.get('university') && !params.get('faculty');
}
