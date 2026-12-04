// Form rules shared by the browser (instant feedback) and the server (the real check). The messages are the
// original site's own wording where it had them.

export interface ContactInput { name: string; email: string; accountId: string; subject: string; message: string }
export type FieldErrors = Partial<Record<keyof ContactInput, string>>;

export const LIMITS = { name: 100, email: 254, accountId: 40, subject: 150, messageMin: 10, messageMax: 5000 } as const;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isEmail(v: string): boolean {
  return v.length <= LIMITS.email && EMAIL.test(v);
}

export function validateContact(f: ContactInput): FieldErrors {
  const e: FieldErrors = {};
  const name = f.name.trim(), email = f.email.trim(), message = f.message.trim();
  if (!name) e.name = 'Please enter your name';
  else if (name.length > LIMITS.name) e.name = `Please keep your name under ${LIMITS.name} characters`;
  if (!email) e.email = 'Please enter your email address';
  else if (!isEmail(email)) e.email = 'Please enter a valid email address';
  if (f.accountId.trim().length > LIMITS.accountId) e.accountId = `Account ID can be at most ${LIMITS.accountId} characters`;
  else if (f.accountId.trim() && !/^[A-Za-z0-9-]+$/.test(f.accountId.trim())) e.accountId = 'Account ID can contain only letters, numbers and dashes';
  if (f.subject.trim().length > LIMITS.subject) e.subject = `Please keep the subject under ${LIMITS.subject} characters`;
  if (!message) e.message = 'Please enter your message';
  else if (message.length < LIMITS.messageMin) e.message = 'Message must be at least 10 characters';
  else if (message.length > LIMITS.messageMax) e.message = `Please keep your message under ${LIMITS.messageMax} characters`;
  return e;
}
