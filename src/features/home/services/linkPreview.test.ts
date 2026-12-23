// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/shared/services/api', () => ({ getFacultyLinks: vi.fn() }));

import { getFacultyLinks } from '@/shared/services/api';
import { extractPreviewImage, linkPreviewResponse } from './linkPreview';

const fetchMock = vi.fn();
const page = (html: string, url = 'https://site.test/page') => {
  const response = new Response(html, { headers: { 'content-type': 'text/html' } });
  Object.defineProperty(response, 'url', { value: url });
  return response;
};
const meta = (content: string) => `<head><meta property="og:image" content="${content}"></head>`;

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal('fetch', fetchMock);
  vi.mocked(getFacultyLinks).mockResolvedValue({
    data: [{ id: 's1', name: 'S', links: [{ id: 'l1', label: 'L', url: 'https://site.test' }] }],
    error: null,
  });
});
afterEach(() => vi.unstubAllGlobals());

describe('extractPreviewImage', () => {
  it.each([
    [meta('https://cdn.test/a.png?x=1&amp;y=2'), 'https://cdn.test/a.png?x=1&y=2'],
    [meta('/img/a.png'), 'https://site.test/img/a.png'],
    [`<meta content='https://cdn.test/b.png' name='twitter:image'>`, 'https://cdn.test/b.png'],
    [meta('http://cdn.test/insecure.png'), null],
    [meta(''), null],
    ['<title>nothing</title>', null],
  ])('%s', (html, expected) => {
    expect(extractPreviewImage(html, 'https://site.test/page')).toBe(expected);
  });
});

describe('linkPreviewResponse', () => {
  it('redirects to the image of a link the faculty has, cached on the CDN', async () => {
    fetchMock.mockResolvedValue(page(meta('https://cdn.test/a.png')));

    const response = await linkPreviewResponse('f1', 'l1');

    expect(response.status).toBe(302);
    expect(response.headers.get('location')).toBe('https://cdn.test/a.png');
    expect(response.headers.get('cache-control')).toContain('s-maxage=');
    expect(fetchMock).toHaveBeenCalledWith('https://site.test', expect.anything());
  });

  // Never an open proxy: only the URLs the faculty already publishes.
  it.each([
    ['f1', 'unknown'],
    [null, 'l1'],
    ['f1', null],
  ])('answers 404 without fetching for faculty %s and link %s', async (faculty, link) => {
    const response = await linkPreviewResponse(faculty, link);

    expect(response.status).toBe(404);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('answers 404 when the page has no image or cannot be read', async () => {
    fetchMock.mockResolvedValueOnce(page('<title>x</title>'));
    expect((await linkPreviewResponse('f1', 'l1')).status).toBe(404);

    fetchMock.mockRejectedValueOnce(new Error('timeout'));
    expect((await linkPreviewResponse('f1', 'l1')).status).toBe(404);
  });
});
