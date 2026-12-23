import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getCareerPlans } from '@/shared/services/api';
import ListOfSubjects from './ListOfSubjects';

vi.mock('@/shared/services/api', () => ({ getCareerPlans: vi.fn() }));

const PLAN_ID = 'e1e2acd5-d08b-4375-9050-8640164d3503';

const subject = {
  id: 's1',
  title: 'Matemática I',
  year: 1,
  quadmester: 1,
  careers: [
    {
      careerId: 'c1',
      careerName: 'Contador Público',
      facultyName: 'Económicas',
      universityName: 'UNICEN',
      planId: PLAN_ID,
      year: 1,
      quadmester: 1,
    },
  ],
  resourceCounts: { resumen: 0, parcial: 0, final: 0 },
};

function renderList(item: object = subject) {
  render(
    <ListOfSubjects
      {...({
        subjects: [item],
        onClearAll: vi.fn(),
        loading: false,
        hasMore: false,
        showMore: vi.fn(),
        activeCareerId: 'c1',
        homeQuery: '',
      } as unknown as React.ComponentProps<typeof ListOfSubjects>)}
    />,
  );
}

describe('ListOfSubjects plan label', () => {
  beforeEach(() => {
    vi.mocked(getCareerPlans).mockResolvedValue({
      data: [{ id: PLAN_ID, careerId: 'c1', name: 'Plan 2018', year: 2018 }],
      error: null,
    });
  });

  it('shows the plan year, not the digits at the end of the plan id', async () => {
    renderList();

    expect(await screen.findByText('Plan 2018')).toBeInTheDocument();
    expect(screen.queryByText('Plan 3503')).not.toBeInTheDocument();
    expect(getCareerPlans).toHaveBeenCalledWith('c1');
  });

  it('omits the term for subjects without a fixed one', async () => {
    renderList({
      ...subject,
      quadmester: null,
      careers: [{ ...subject.careers[0], quadmester: null }],
    });

    expect(await screen.findByText('Plan 2018')).toBeInTheDocument();
    expect(screen.queryByText(/Cuatrimestre/)).not.toBeInTheDocument();
  });

  it('shows no plan label when the plans cannot be loaded', async () => {
    vi.mocked(getCareerPlans).mockResolvedValue({ data: [], error: 'boom' });
    renderList();

    expect(await screen.findByText('Matemática I')).toBeInTheDocument();
    expect(screen.queryByText(/^Plan /)).not.toBeInTheDocument();
  });
});
