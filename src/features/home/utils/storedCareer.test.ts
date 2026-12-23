import { beforeEach, describe, expect, it } from 'vitest';
import { readStoredCareer, writeStoredCareer, STORED_CAREERS_KEY } from './storedCareer';

beforeEach(() => {
  localStorage.clear();
});

describe('storedCareer', () => {
  it('returns null when nothing is stored', () => {
    expect(readStoredCareer('f1')).toBeNull();
  });

  it('stores and reads back the career and plan of a faculty', () => {
    writeStoredCareer('f1', { careerId: 'c1', planId: 'c1-2024' });
    expect(readStoredCareer('f1')).toEqual({ careerId: 'c1', planId: 'c1-2024' });
  });

  it('keeps one choice per faculty: another faculty never gets it', () => {
    writeStoredCareer('f1', { careerId: 'c1', planId: 'c1-2024' });
    writeStoredCareer('f2', { careerId: 'c2', planId: '' });

    expect(readStoredCareer('f1')).toEqual({ careerId: 'c1', planId: 'c1-2024' });
    expect(readStoredCareer('f2')).toEqual({ careerId: 'c2', planId: '' });
    expect(readStoredCareer('f3')).toBeNull();
  });

  it('forgets the faculty choice when written without a career', () => {
    writeStoredCareer('f1', { careerId: 'c1', planId: 'c1-2024' });
    writeStoredCareer('f2', { careerId: 'c2', planId: '' });

    writeStoredCareer('f1', { careerId: '', planId: '' });

    expect(readStoredCareer('f1')).toBeNull();
    expect(readStoredCareer('f2')).toEqual({ careerId: 'c2', planId: '' });
  });

  it('returns null when the stored value is corrupt', () => {
    localStorage.setItem(STORED_CAREERS_KEY, '{ not json');
    expect(readStoredCareer('f1')).toBeNull();
  });

  it('ignores entries with the wrong shape', () => {
    localStorage.setItem(
      STORED_CAREERS_KEY,
      JSON.stringify({ f1: { careerId: 42 }, f2: 'c2', f3: { careerId: 'c3', planId: 7 } }),
    );
    expect(readStoredCareer('f1')).toBeNull();
    expect(readStoredCareer('f2')).toBeNull();
    // A broken plan alone doesn't lose the career.
    expect(readStoredCareer('f3')).toEqual({ careerId: 'c3', planId: '' });
  });

  it('starts over when the stored value is not a map', () => {
    localStorage.setItem(STORED_CAREERS_KEY, JSON.stringify(['c1']));
    writeStoredCareer('f1', { careerId: 'c1', planId: '' });
    expect(readStoredCareer('f1')).toEqual({ careerId: 'c1', planId: '' });
  });

  it('does nothing without a faculty', () => {
    writeStoredCareer('', { careerId: 'c1', planId: '' });
    expect(localStorage.getItem(STORED_CAREERS_KEY)).toBeNull();
  });
});
