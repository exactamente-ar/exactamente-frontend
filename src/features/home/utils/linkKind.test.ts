import { describe, expect, it } from 'vitest';
import { linkHost, linkKind } from './linkKind';

describe('linkKind', () => {
  it.each([
    ['https://chat.whatsapp.com/abc', 'whatsapp'],
    ['https://drive.google.com/drive/folders/1', 'drive'],
    ['https://docs.google.com/spreadsheets/d/1', 'document'],
    ['https://forms.gle/abc', 'document'],
    ['https://www.google.com/maps/d/viewer?mid=1', 'map'],
    ['https://youtube.com/shorts/abc', 'video'],
    ['https://youtu.be/abc', 'video'],
    ['https://exa.unicen.edu.ar/ingreso', 'web'],
    ['not a url', 'web'],
  ])('%s is %s', (url, kind) => {
    expect(linkKind(url)).toBe(kind);
  });

  it('shows the host without www', () => {
    expect(linkHost('https://www.econ.unicen.edu.ar/x?y=1')).toBe('econ.unicen.edu.ar');
    expect(linkHost('not a url')).toBe('');
  });
});
