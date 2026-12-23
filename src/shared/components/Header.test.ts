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

// The socials live in the footer: the header keeps the faculty chip and the
// two actions (Colaborar, Subir Recurso), on desktop and in the mobile menu.
describe('Header.astro', () => {
  it.each(SOCIAL)('has no $label link', async ({ href }) => {
    const html = await render();

    expect(html).not.toContain(`href="${href}"`);
  });

  it('keeps Colaborar and Subir Recurso', async () => {
    const html = await render();

    expect(html).toContain('href="/colaborar"');
    expect(html).toContain('href="/upload"');
  });
});

// Navigating must not remount the header: its islands would reload and flicker.
describe('Header.astro across navigations', () => {
  it('persists the header element', async () => {
    const html = await render();

    expect(html).toMatch(/<header\b[^>]*data-astro-transition-persist/);
  });
});
