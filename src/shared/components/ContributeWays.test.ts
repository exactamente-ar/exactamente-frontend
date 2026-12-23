// @vitest-environment node
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import ContributeWays from './ContributeWays.astro';

describe('ContributeWays.astro', () => {
  it('offers ways to help without money', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(ContributeWays);

    expect(html).toContain('href="/upload"');
    expect(html).toContain('href="https://wa.me/?text=');
    expect(html).toContain(encodeURIComponent('https://www.exactamente.com.ar'));
    expect(html).toContain('href="https://github.com/exactamente-ar"');
  });
});
