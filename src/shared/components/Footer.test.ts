// @vitest-environment node
// jsdom reemplaza TextEncoder por una versión cuyo Uint8Array es de otro realm,
// y esbuild (que usa el compilador de Astro por debajo) valida ese invariante y
// explota. Los tests de .astro renderizan a string, así que no necesitan DOM.
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import Footer from './Footer.astro';

// Los componentes .astro no se pueden montar en jsdom: se renderizan a string
// con el Container API y se asserta sobre el HTML resultante.
describe('Footer.astro', () => {
  it('muestra los sponsors por defecto', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(Footer);

    expect(html).toContain('Con el apoyo de');
    expect(html).toContain('HackTandil');
  });

  it('oculta el bloque de sponsors con hideSponsor', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(Footer, {
      props: { hideSponsor: true },
    });

    expect(html).not.toContain('Con el apoyo de');
  });

  it('siempre tiene un link a /colaborar', async () => {
    const container = await AstroContainer.create();

    const conSponsors = await container.renderToString(Footer);
    const sinSponsors = await container.renderToString(Footer, {
      props: { hideSponsor: true },
    });

    expect(conSponsors).toContain('href="/colaborar"');
    expect(sinSponsors).toContain('href="/colaborar"');
  });

  // El índice plano de materias es la puerta de entrada de los crawlers que
  // no ejecutan JS: tiene que estar enlazado desde todas las páginas.
  it('siempre tiene un link a /materias', async () => {
    const container = await AstroContainer.create();

    const conSponsors = await container.renderToString(Footer);
    const sinSponsors = await container.renderToString(Footer, {
      props: { hideSponsor: true },
    });

    expect(conSponsors).toMatch(/<a[^>]*href="\/materias"[^>]*>\s*Ver todas las materias/);
    expect(sinSponsors).toContain('href="/materias"');
  });

  // zinc-500/600 fall under 4.5:1 on the dark page background.
  it('no usa grises de bajo contraste para el texto', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(Footer);

    expect(html).not.toMatch(/\btext-zinc-(500|600)\b/);
  });

  it.each([
    { href: 'https://www.instagram.com/exactamente.ar/', label: 'Instagram de Exactamente' },
    { href: 'https://x.com/exactamente_ar', label: 'X de Exactamente' },
    { href: 'https://github.com/exactamente-ar', label: 'GitHub de Exactamente' },
  ])('tiene el link a $label, con nombre accesible e ícono oculto', async ({ href, label }) => {
    const container = await AstroContainer.create();

    for (const props of [{}, { hideSponsor: true }]) {
      const html = await container.renderToString(Footer, { props });
      const link = [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)].find(([, attrs]) =>
        attrs.includes(`href="${href}"`),
      );

      expect(link).toBeDefined();
      const [, attrs, body] = link!;
      expect(attrs).toContain(`aria-label="${label}"`);
      expect(attrs).toContain('target="_blank"');
      expect(attrs).toContain('rel="noopener noreferrer"');
      expect(attrs).toMatch(/\bsize-11\b/);
      expect(body).toMatch(/<svg\b[^>]*aria-hidden="true"/);
    }
  });

  // The footer is shared by every faculty: it can't name or link a single one.
  it.each([{}, { hideSponsor: true }])(
    'has nothing specific to one faculty (%o)',
    async (props) => {
      const container = await AstroContainer.create();
      const html = await container.renderToString(Footer, { props });

      expect(html).not.toContain('exa.unicen.edu.ar');
      expect(html).not.toContain('guarani.unicen.edu.ar');
      expect(html).not.toContain('Ciencias Exactas');
    },
  );
});
