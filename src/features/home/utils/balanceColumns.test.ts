import { describe, expect, it } from 'vitest';
import { balanceColumns } from './balanceColumns';

const item = (id: string, weight: number) => ({ id, weight });
const byWeight = (i: { weight: number }) => i.weight;

describe('balanceColumns', () => {
  it('puts every item in one column when there is a single column', () => {
    const items = [item('a', 3), item('b', 1)];
    expect(balanceColumns(items, 1, byWeight)).toEqual([items]);
  });

  it('adds each item to the shortest column so far, keeping their order inside a column', () => {
    const [a, b, c, d, e] = [item('a', 5), item('b', 4), item('c', 2), item('d', 3), item('e', 1)];

    const columns = balanceColumns([a, b, c, d, e], 2, byWeight);

    // a→0 (5) · b→1 (4) · c→1 (6) · d→0 (8) · e→1 (7)
    expect(columns).toEqual([
      [a, d],
      [b, c, e],
    ]);
  });

  it('returns empty columns when there are fewer items than columns', () => {
    expect(balanceColumns([item('a', 1)], 3, byWeight)).toEqual([[item('a', 1)], [], []]);
  });
});
