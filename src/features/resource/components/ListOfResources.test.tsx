import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { ResourceFetch } from '@/features/resource/types/resource';
import ListOfResources from './ListOfResources';

const build = (
  title: string,
  examYear: number | null,
  examMonth: number | null,
): ResourceFetch => ({
  id: title,
  title,
  type: 'parcial',
  subtype: null,
  examYear,
  examMonth,
  topic: null,
  fileUrl: 'https://files.example.com/r.pdf',
});

const renderList = (resources: ResourceFetch[]) =>
  render(<ListOfResources resources={resources} type='parciales' error={null} loading={false} />);

const titles = () => screen.getAllByRole('heading', { level: 5 }).map((h) => h.textContent);

describe('ListOfResources', () => {
  it('lists dated resources newest first and undated ones in their own section', () => {
    renderList([
      build('Undated B', null, null),
      build('Old', 2019, 5),
      build('Undated A', null, null),
      build('New', 2024, 6),
    ]);

    expect(titles()).toEqual(['New', 'Old', 'Undated A', 'Undated B']);
    expect(screen.getByRole('heading', { name: 'Sin fecha' })).toBeInTheDocument();
  });

  it('has no "Sin fecha" heading when every resource has a date', () => {
    renderList([build('New', 2024, 6)]);

    expect(screen.queryByRole('heading', { name: 'Sin fecha' })).not.toBeInTheDocument();
  });

  it('does not mark an undated resource as the most recent one', () => {
    renderList([build('Undated', null, null)]);

    expect(screen.queryByText('Más reciente')).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Sin fecha' })).not.toBeInTheDocument();
  });

  it('shows the year when the month is unknown', () => {
    renderList([build('Year only', 2020, null)]);

    expect(screen.getByText('2020')).toBeInTheDocument();
  });
});
