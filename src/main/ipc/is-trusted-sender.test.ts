import {describe, expect, it} from 'vitest';
import {isTrustedSender} from './is-trusted-sender';

describe('isTrustedSender', () => {
  it('trusts the packaged renderer loaded from disk', () => {
    expect(
      isTrustedSender('file:///C:/Estante/resources/app.asar/out/renderer/index.html', undefined),
    ).toBe(true);
  });

  it('trusts the development server only while developing', () => {
    expect(isTrustedSender('http://localhost:5173/', 'http://localhost:5173')).toBe(true);
    expect(isTrustedSender('http://localhost:5173/', undefined)).toBe(false);
  });

  it('rejects any other origin', () => {
    expect(isTrustedSender('https://example.com/', 'http://localhost:5173')).toBe(false);
    expect(isTrustedSender('https://example.com/', undefined)).toBe(false);
  });

  it('rejects a missing or malformed sender', () => {
    expect(isTrustedSender(undefined, undefined)).toBe(false);
    expect(isTrustedSender('not a url', undefined)).toBe(false);
  });
});
