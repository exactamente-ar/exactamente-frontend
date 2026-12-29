import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { Subject } from '@/features/home/types/subjects';
import InfoSubjectSelect from './InfoSubjectSelect';

const ingreso = {
  id: 's1',
  title: 'Matemática',
  year: 0,
  quadmester: null,
  required: [],
  correlatives: [],
} as unknown as Subject;

describe('InfoSubjectSelect — ingreso', () => {
  it('says "Ingreso" and shows no quadmester', () => {
    const { container } = render(
      <InfoSubjectSelect subjectCurrent={ingreso} correlatives={[]} subjects={[ingreso]} />,
    );

    expect(screen.getByText('Ingreso')).toBeTruthy();
    expect(container.textContent).not.toContain('0°');
    expect(container.textContent).not.toContain('Cuatrimestre');
  });
});
