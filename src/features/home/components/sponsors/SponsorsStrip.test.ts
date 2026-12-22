// @vitest-environment node
// .astro components render to a string with the Container API (see
// Footer.test.ts for why the environment is node).
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import SponsorsStrip from './SponsorsStrip.astro';

describe('SponsorsStrip.astro', () => {
  // zinc-500/600 fall under 4.5:1 on the dark page background.
  it('does not use low-contrast greys for its text', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(SponsorsStrip);

    expect(html).toContain('Con el apoyo de');
    expect(html).not.toMatch(/\btext-zinc-(500|600)\b/);
  });
});
