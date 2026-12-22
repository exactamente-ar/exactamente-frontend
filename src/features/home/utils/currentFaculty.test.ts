import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getCurrentFaculty,
  publishCurrentFaculty,
  subscribeCurrentFaculty,
} from './currentFaculty';

const exactas = {
  id: 'f1',
  name: 'Facultad de Ciencias Exactas',
  shortName: 'Exactas',
  imageUrl: null,
  logoUrl: null,
  description: null,
};

afterEach(() => publishCurrentFaculty(null));

describe('currentFaculty store', () => {
  it('starts empty: no page has published a faculty', () => {
    expect(getCurrentFaculty()).toBeNull();
  });

  it('notifies subscribers when the home publishes its faculty', () => {
    const listener = vi.fn();
    const unsubscribe = subscribeCurrentFaculty(listener);

    publishCurrentFaculty(exactas);

    expect(getCurrentFaculty()).toBe(exactas);
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
  });

  it('does not notify when the same faculty is published again', () => {
    publishCurrentFaculty(exactas);
    const listener = vi.fn();
    const unsubscribe = subscribeCurrentFaculty(listener);

    publishCurrentFaculty(exactas);

    expect(listener).not.toHaveBeenCalled();
    unsubscribe();
  });

  it('stops notifying after unsubscribe', () => {
    const listener = vi.fn();
    subscribeCurrentFaculty(listener)();

    publishCurrentFaculty(exactas);

    expect(listener).not.toHaveBeenCalled();
  });
});
