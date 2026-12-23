import { getFacultyLinks } from '@/shared/services/api';

const TIMEOUT_MS = 5000;
// YouTube and friends put their meta tags far down the page.
const MAX_HTML_CHARS = 1_000_000;
// Sites serve their preview tags to link unfurlers like this one.
const USER_AGENT = 'facebookexternalhit/1.1';

// A day on the CDN: WhatsApp and Google image URLs are signed and expire.
const FOUND_CACHE = 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=3600';
const MISSING_CACHE = 'public, max-age=600, s-maxage=3600';

/** The `og:image` (or `twitter:image`) of a page, only if it is served over https. */
export function extractPreviewImage(html: string, pageUrl: string): string | null {
  const tag = html
    .match(/<meta\b[^>]*>/gi)
    ?.find((meta) => /["'](og:image|twitter:image)["']/i.test(meta));
  const content = tag?.match(/\bcontent=(["'])(.*?)\1/i)?.[2]?.replaceAll('&amp;', '&');
  if (!content) return null;
  try {
    const url = new URL(content, pageUrl);
    return url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}

async function findPreviewImage(pageUrl: string): Promise<string | null> {
  try {
    const response = await fetch(pageUrl, {
      headers: { 'user-agent': USER_AGENT },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) return null;
    const html = (await response.text()).slice(0, MAX_HTML_CHARS);
    return extractPreviewImage(html, response.url || pageUrl);
  } catch {
    return null;
  }
}

const notFound = () =>
  new Response(null, { status: 404, headers: { 'cache-control': MISSING_CACHE } });

/**
 * Redirects to the preview image of one faculty link. The browser can't read
 * another site's HTML (CORS), so the server does. It takes ids, not a URL, so
 * it only ever fetches links the faculty already publishes.
 */
export async function linkPreviewResponse(
  facultyId: string | null,
  linkId: string | null,
): Promise<Response> {
  if (!facultyId || !linkId) return notFound();
  const { data, error } = await getFacultyLinks(facultyId);
  if (error !== null) return notFound();
  const link = data.flatMap((section) => section.links).find((l) => l.id === linkId);
  if (!link || !/^https?:\/\//.test(link.url)) return notFound();

  const image = await findPreviewImage(link.url);
  if (!image) return notFound();
  return new Response(null, {
    status: 302,
    headers: { location: image, 'cache-control': FOUND_CACHE },
  });
}
