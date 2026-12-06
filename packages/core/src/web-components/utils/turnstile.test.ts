import { describe, expect, it } from 'vite-plus/test';
import { contactLinks, holdSubmit, scriptSrc, validSiteKey } from './turnstile.ts';

describe('turnstile helpers', () => {
  it('accepts a real-shaped site key and refuses junk', () => {
    expect(validSiteKey('0x4AAAAAAAbcdefGHIJ')).toBe(true);
    expect(validSiteKey('')).toBe(false);
    expect(validSiteKey('"><script>')).toBe(false);
    expect(validSiteKey(null)).toBe(false);
  });
  it('requests explicit rendering with the named onload hook', () => {
    expect(scriptSrc('cb')).toBe(
      'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=cb',
    );
  });
  it('holds a submit only while a live widget has no token', () => {
    expect(holdSubmit({ live: true, token: '' })).toBe(true);
    expect(holdSubmit({ live: true, token: 'x' })).toBe(false);
    expect(holdSubmit({ live: false, token: '' })).toBe(false);
  });
  it('stops holding once the check has failed, so a blocked script cannot trap the form', () => {
    expect(holdSubmit({ live: true, token: '', failed: true })).toBe(false);
    expect(holdSubmit({ live: true, token: '', failed: false })).toBe(true);
  });
});

describe('a required check', () => {
  it('keeps holding after a failure, because the server would refuse a token-less post', () => {
    expect(holdSubmit({ live: true, token: '', failed: true, required: true })).toBe(true);
  });
  it('still releases once a token exists, and never holds a widget that is not live', () => {
    expect(holdSubmit({ live: true, token: 'x', failed: true, required: true })).toBe(false);
    expect(holdSubmit({ live: false, token: '', required: true })).toBe(false);
  });
});

describe('contactLinks', () => {
  it('turns a valid phone and email into tel: and mailto: links', () => {
    expect(contactLinks({ phone: '+1 (613) 555-0123', email: 'hello@acme.ca' })).toEqual([
      { kind: 'phone', href: 'tel:+16135550123', label: '+1 (613) 555-0123' },
      { kind: 'email', href: 'mailto:hello@acme.ca', label: 'hello@acme.ca' },
    ]);
  });
  it('drops anything that could not safely be a link', () => {
    expect(contactLinks({ phone: 'javascript:alert(1)', email: 'a b@c.d' })).toEqual([]);
    expect(contactLinks({ phone: '123', email: '<x>@y.z' })).toEqual([]);
    expect(contactLinks({})).toEqual([]);
  });
});
