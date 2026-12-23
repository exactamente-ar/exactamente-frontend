export type LinkKind = 'whatsapp' | 'drive' | 'document' | 'map' | 'video' | 'web';

function parse(url: string): URL | null {
  try {
    return new URL(url);
  } catch {
    return null;
  }
}

/** The site a link goes to, to show under its name. */
export function linkHost(url: string): string {
  return parse(url)?.hostname.replace(/^www\./, '') ?? '';
}

/** What a link leads to, guessed from its address, to pick its icon. */
export function linkKind(url: string): LinkKind {
  const host = linkHost(url);
  if (host.endsWith('whatsapp.com') || host === 'wa.me') return 'whatsapp';
  if (host === 'drive.google.com') return 'drive';
  if (host === 'docs.google.com' || host === 'forms.gle') return 'document';
  if (host === 'maps.app.goo.gl' || parse(url)?.pathname.startsWith('/maps')) return 'map';
  if (host === 'youtube.com' || host === 'youtu.be') return 'video';
  return 'web';
}
