// @vitest-environment node
import reactRenderer from '@astrojs/react/server.js';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Subject } from '@/features/home/types/subjects';

vi.mock('@/shared/services/api', () => ({ getSubjectById: vi.fn(), getResources: vi.fn() }));
// The React island and the layout are not what is under test.
vi.mock('@/features/resource/components/ResourcesView', () => ({ default: () => null }));

import { getResources, getSubjectById } from '@/shared/services/api';
import Finales from '@/pages/[id]/finales.astro';
import Parciales from '@/pages/[id]/parciales.astro';
import Resumenes from '@/pages/[id]/resumenes.astro';

const subject = (year: number) =>
  ({
    id: 's1',
    title: 'Matemática',
    year,
    quadmester: null,
    careers: [],
    description: '',
  }) as unknown as Subject;

async function open(page: typeof Finales, year: number, path: string) {
  vi.mocked(getSubjectById).mockResolvedValue(subject(year));
  const container = await AstroContainer.create();
  // The layout has React islands of its own.
  container.addServerRenderer({ name: '@astrojs/react', renderer: reactRenderer });
  container.addClientRenderer({ name: '@astrojs/react', entrypoint: '@astrojs/react/client.js' });
  return container.renderToResponse(page, {
    params: { id: 's1' },
    request: new Request(`http://localhost/s1/${path}`),
  });
}

beforeEach(() => {
  vi.mocked(getResources).mockResolvedValue({ data: [], error: null });
});

describe('resource pages of an ingreso subject', () => {
  it.each([
    ['resumenes', Resumenes],
    ['parciales', Parciales],
  ])('%s has no finals tab', async (path, page) => {
    const html = await (await open(page, 0, path)).text();

    expect(html).not.toContain('./finales');
  });

  it('keeps the finals tab on other subjects', async () => {
    const html = await (await open(Resumenes, 1, 'resumenes')).text();

    expect(html).toContain('./finales');
  });

  it('sends the finals URL to the summaries, keeping the way back home', async () => {
    const res = await open(Finales, 0, 'finales?home=year%3D0');

    expect(res.status).toBe(302);
    expect(res.headers.get('Location')).toBe('/s1/resumenes?home=year%3D0');
  });
});
