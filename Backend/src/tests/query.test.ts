import { qs } from '../core/utils/query';

describe('qs (query string helper)', () => {
  it('returns string value as-is', () => {
    expect(qs('hello')).toBe('hello');
  });

  it('returns first element if array', () => {
    expect(qs(['a', 'b'])).toBe('a');
  });

  it('returns fallback for undefined', () => {
    expect(qs(undefined)).toBe('');
  });

  it('returns custom fallback for undefined', () => {
    expect(qs(undefined, 'default')).toBe('default');
  });

  it('returns empty string for number', () => {
    expect(qs(42)).toBe('');
  });

  it('returns empty string for object', () => {
    expect(qs({})).toBe('');
  });

  it('returns first string if array of mixed types', () => {
    expect(qs(['first', 123])).toBe('first');
  });
});
