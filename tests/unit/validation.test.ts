import { describe, expect, it } from 'vitest';
import { isEmail, validateContact, type ContactInput } from '@/lib/validation';

const ok: ContactInput = { name: 'Asha Rao', email: 'asha@example.com', accountId: '', subject: '', message: 'I would like to know more.' };

describe('validateContact', () => {
  it('accepts a complete message', () => expect(validateContact(ok)).toEqual({}));
  it('uses the original wording for missing fields', () => {
    expect(validateContact({ ...ok, name: ' ', email: '', message: '' })).toEqual({
      name: 'Please enter your name', email: 'Please enter your email address', message: 'Please enter your message',
    });
  });
  it('rejects an invalid email', () => expect(validateContact({ ...ok, email: 'asha@' }).email).toBe('Please enter a valid email address'));
  it('requires at least 10 characters of message', () => expect(validateContact({ ...ok, message: 'too short' }).message).toBe('Message must be at least 10 characters'));
  it('limits lengths', () => {
    expect(validateContact({ ...ok, name: 'x'.repeat(101) }).name).toMatch(/under 100/);
    expect(validateContact({ ...ok, subject: 'x'.repeat(151) }).subject).toMatch(/under 150/);
    expect(validateContact({ ...ok, message: 'x'.repeat(5001) }).message).toMatch(/under 5000/);
  });
  it('allows only letters, numbers and dashes in the account id', () => {
    expect(validateContact({ ...ok, accountId: 'yp-000123' })).toEqual({});
    expect(validateContact({ ...ok, accountId: '<script>' }).accountId).toBeDefined();
  });
});

describe('isEmail', () => {
  it.each(['a@b.co', 'first.last+tag@sub.example.org'])('accepts %s', (e) => expect(isEmail(e)).toBe(true));
  it.each(['', 'plain', 'a@b', 'a b@c.de', `${'x'.repeat(250)}@b.co`])('rejects %s', (e) => expect(isEmail(e)).toBe(false));
});
