import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { SubjectCareer } from '@/features/home/types/subjects';
import CardSubject from './CardSubject';

const career = (overrides: Partial<SubjectCareer> = {}): SubjectCareer => ({
  careerId: 'sistemas',
  careerName: 'Ingeniería de Sistemas',
  facultyId: 'exactas',
  facultyName: 'Ciencias Exactas',
  universityName: 'UNICEN',
  planId: 'sistemas-2024',
  year: 1,
  quadmester: 1,
  ...overrides,
});

function renderCard(careers: SubjectCareer[], activeCareerId: string, activePlanId?: string) {
  render(
    <CardSubject
      id='s1'
      title='Álgebra'
      shortName='ALG'
      url='/s1'
      quadmester={1}
      year={1}
      careers={careers}
      activeCareerId={activeCareerId}
      activePlanId={activePlanId}
      planYears={{ 'sistemas-2011': 2011, 'sistemas-2024': 2023 }}
      resourceCounts={{ resumen: 0, parcial: 0, final: 0 }}
      homeQuery=''
    />,
  );
  const href = screen.getByText('Resumenes').closest('a')!.getAttribute('href')!;
  return new URLSearchParams(href.split('?')[1]);
}

describe('CardSubject — link para subir', () => {
  it('lleva la facultad de la carrera activa, además de carrera, plan y materia', () => {
    const params = renderCard(
      [
        career(),
        career({ careerId: 'contador', facultyId: 'economicas', planId: 'contador-2011' }),
      ],
      'contador',
    );

    expect(params.get('facultyId')).toBe('economicas');
    expect(params.get('careerId')).toBe('contador');
    expect(params.get('planId')).toBe('contador-2011');
    expect(params.get('subjectId')).toBe('s1');
    expect(params.get('type')).toBe('resumen');
  });

  it('sin carrera activa usa la primera carrera de la materia, con su facultad', () => {
    const params = renderCard([career()], '');

    expect(params.get('facultyId')).toBe('exactas');
    expect(params.get('careerId')).toBe('sistemas');
    expect(params.get('planId')).toBe('sistemas-2024');
  });
});

describe('CardSubject — contraste', () => {
  // zinc-500/600 fall under 4.5:1 on the dark card: only decorative glyphs,
  // hidden from assistive tech, may use them.
  it('only uses low-contrast greys on decorative, aria-hidden text', () => {
    const { container } = render(
      <CardSubject
        id='s1'
        title='Álgebra'
        shortName='ALG'
        url='/s1'
        quadmester={1}
        year={1}
        careers={[career()]}
        activeCareerId='sistemas'
        resourceCounts={{ resumen: 0, parcial: 2, final: 0 }}
        homeQuery=''
      />,
    );

    const dim = container.querySelectorAll('[class*="text-zinc-500"], [class*="text-zinc-600"]');
    for (const el of dim) {
      const classes = el.getAttribute('class') ?? '';
      // hover: variants only apply on hover; the resting color is what counts.
      if (!/(^|\s)text-zinc-(500|600)\b/.test(classes)) continue;
      expect(el).toHaveAttribute('aria-hidden', 'true');
    }
  });
});

describe('CardSubject — ingreso', () => {
  it('says "Ingreso" instead of a year number', () => {
    renderCard([career({ year: 0, quadmester: null })], '');

    expect(screen.getByText('Ingreso')).toBeTruthy();
    expect(screen.queryByText(/0º/)).toBeNull();
    expect(screen.queryByText(/Cuatrimestre/)).toBeNull();
  });
});

describe('CardSubject — resource types', () => {
  it('has no finals on an ingreso subject', () => {
    renderCard([career({ year: 0, quadmester: null })], '');

    expect(screen.getByText('Parciales')).toBeTruthy();
    expect(screen.queryByText('Finales')).toBeNull();
  });

  it('keeps finals on every other subject', () => {
    renderCard([career()], '');

    expect(screen.getByText('Finales')).toBeTruthy();
  });
});

describe('CardSubject — plan elegido', () => {
  // A subject shared by two plans of a career has one entry per plan.
  const bothPlans = [career({ planId: 'sistemas-2011' }), career()];

  it('shows the selected plan, not the first one of the career', () => {
    const params = renderCard(bothPlans, 'sistemas', 'sistemas-2024');

    expect(screen.getByText(/Plan 2023/)).toBeInTheDocument();
    expect(screen.queryByText(/Plan 2011/)).not.toBeInTheDocument();
    expect(params.get('planId')).toBe('sistemas-2024');
  });

  it('falls back to the career when the selected plan does not include the subject', () => {
    const params = renderCard(bothPlans, 'sistemas', 'all');

    expect(params.get('planId')).toBe('sistemas-2011');
  });
});
