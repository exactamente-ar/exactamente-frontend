import { useEffect, useState } from 'react';
import { getCareerPlans } from '@/shared/services/api';

/**
 * Plan year by plan id, for the careers on screen.
 *
 * Plan ids are opaque (UUIDs for newer careers), so the year cannot be read from them.
 * `getCareerPlans` is cached, so repeated career ids do not repeat the request.
 */
export function usePlanYears(careerIds: string[]): Record<string, number> {
  const [years, setYears] = useState<Record<string, number>>({});
  const key = [...new Set(careerIds)].sort().join(',');

  useEffect(() => {
    if (!key) return;
    let cancelled = false;

    Promise.all(key.split(',').map((careerId) => getCareerPlans(careerId))).then((results) => {
      if (cancelled) return;
      const loaded = results.flatMap(({ data }) => data.map((plan) => [plan.id, plan.year]));
      setYears((previous) => ({ ...previous, ...Object.fromEntries(loaded) }));
    });

    return () => {
      cancelled = true;
    };
  }, [key]);

  return years;
}
