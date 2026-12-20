// @vitest-environment node
// .astro components render to a string with the Container API (see
// Footer.test.ts for why the environment is node).
import { getContainerRenderer } from '@astrojs/react';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { describe, expect, it } from 'vitest';
import Header from './Header.astro';

// The header mounts React islands (UserMenu, FacultyChip).
async function render() {
  const renderers = await loadRenderers([getContainerRenderer()]);
  const container = await AstroContainer.create({ renderers });
  return container.renderToString(Header);
}

const SOCIAL = [
  { href: 'https://www.instagram.com/exactamente.ar/', label: 'Instagram de Exactamente' },
  { href: 'https://x.com/exactamente_ar', label: 'X de Exactamente' },
  { href: 'https://github.com/exactamente-ar', label: 'GitHub de Exactamente' },
];

/** Every `<a …>…</a>` pointing at `href`, opening tag and content. */
function linksTo(html: string, href: string): { tag: string; body: string }[] {
  const pattern = /<a\b([^>]*)>([\s\S]*?)<\/a>/g;
  return [...html.matchAll(pattern)]
    .filter(([, attrs]) => attrs.includes(`href="${href}"`))
    .map(([, attrs, body]) => ({ tag: attrs, body }));
}

describe('Header.astro — social links', () => {
  it.each(SOCIAL)('the desktop $label link has an accessible name', async ({ href, label }) => {
    const html = await render();
    const [desktop] = linksTo(html, href);

    expect(desktop.tag).toContain(`aria-label="${label}"`);
  });

  it('hides the social icons from assistive tech', async () => {
    const html = await render();

    for (const { href } of SOCIAL) {
      for (const link of linksTo(html, href)) {
        const svgs = [...link.body.matchAll(/<svg\b[^>]*>/g)].map(([tag]) => tag);
        expect(svgs.length).toBeGreaterThan(0);
        for (const svg of svgs) expect(svg).toContain('aria-hidden="true"');
      }
    }
  });

  it('the icon-only X link in the mobile menu has an accessible name', async () => {
    const html = await render();
    const links = linksTo(html, 'https://x.com/exactamente_ar');

    expect(links).toHaveLength(2);
    for (const link of links) expect(link.tag).toContain('aria-label="X de Exactamente"');
  });

  it('desktop social icons are not dimmed below a readable contrast', async () => {
    const html = await render();

    for (const { href } of SOCIAL) {
      const [desktop] = linksTo(html, href);
      expect(desktop.tag).not.toMatch(/\bopacity-(10|20|25|30|40|50)\b/);
    }
  });
});
