import { ALL_PLANS, DEFAULT_PLAN_YEAR } from '@/features/home/constants/filter';
import type { FilterOption } from '@/features/home/types/filter';

/**
 * The plan to apply once the career's plans are known: the current one if the
 * career has it (or every plan), else its only plan, else the default one.
 */
export function pickPlan(current: string, plans: FilterOption[]): string {
  if (current === ALL_PLANS || plans.some((p) => p.id === current)) return current;
  const next =
    plans.length === 1
      ? plans[0]
      : plans.find((p) => p.id.match(/\d+$/)?.[0] === String(DEFAULT_PLAN_YEAR));
  return next?.id ?? '';
}
