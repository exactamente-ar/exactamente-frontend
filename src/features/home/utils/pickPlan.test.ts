import { describe, expect, it } from 'vitest';
import { ALL_PLANS } from '@/features/home/constants/filter';
import { pickPlan } from './pickPlan';

const PLANS = [
  { id: 'c1-2011', label: 'Plan 2011' },
  { id: 'c1-2024', label: 'Plan 2024' },
];

describe('pickPlan', () => {
  it('keeps a plan the career has', () => {
    expect(pickPlan('c1-2011', PLANS)).toBe('c1-2011');
  });

  it('keeps "all plans" instead of replacing it with the default', () => {
    expect(pickPlan(ALL_PLANS, PLANS)).toBe(ALL_PLANS);
  });

  it('picks the default plan when none is applied', () => {
    expect(pickPlan('', PLANS)).toBe('c1-2024');
  });

  it('picks the only plan, and replaces one the career no longer has', () => {
    expect(pickPlan('c1-1999', [PLANS[0]])).toBe('c1-2011');
  });
});
