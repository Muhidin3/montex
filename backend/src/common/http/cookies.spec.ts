import { readCookie } from './cookies.js';

describe('readCookie', () => {
  it('returns undefined without a header', () => {
    expect(readCookie(undefined, 'sid')).toBeUndefined();
  });

  it('reads a cookie among several', () => {
    expect(readCookie('did=abc; sid=token-1; theme=dark', 'sid')).toBe(
      'token-1',
    );
  });

  it('does not match a cookie whose name only ends with the requested name', () => {
    expect(readCookie('xsid=evil', 'sid')).toBeUndefined();
  });

  it('decodes percent-encoded values', () => {
    expect(readCookie('sid=a%2Bb', 'sid')).toBe('a+b');
  });

  it('keeps values that contain an equals sign', () => {
    expect(readCookie('sid=a=b', 'sid')).toBe('a=b');
  });

  it('returns undefined for an undecodable value', () => {
    expect(readCookie('sid=%E0%A4%A', 'sid')).toBeUndefined();
  });

  it('skips malformed parts', () => {
    expect(readCookie('garbage; sid=ok', 'sid')).toBe('ok');
  });
});
