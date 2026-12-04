// Server-side form schemas (zod). They apply the same rules as lib/validation.ts and additionally strip
// unknown fields and control characters, so only clean, bounded text ever leaves the server.
import 'server-only';
import { z } from 'zod';
import { LIMITS, validateContact, type FieldErrors } from '@/lib/validation';

const clean = (s: string) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
const text = (max: number) => z.string().max(max * 2).transform(clean);

export const contactSchema = z.object({
  name: text(LIMITS.name),
  email: text(LIMITS.email),
  accountId: text(LIMITS.accountId).optional().default(''),
  subject: text(LIMITS.subject).optional().default(''),
  message: text(LIMITS.messageMax),
  website: z.string().max(200).optional().default(''),       // honeypot: must stay empty
  startedAt: z.number().int().nonnegative().optional(),       // when the form was shown (ms since epoch)
});
export type ContactPayload = z.infer<typeof contactSchema>;

export function checkContact(body: unknown): { ok: true; data: ContactPayload } | { ok: false; fieldErrors?: FieldErrors } {
  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) return { ok: false };
  const fieldErrors = validateContact(parsed.data);
  if (Object.keys(fieldErrors).length) return { ok: false, fieldErrors };
  return { ok: true, data: parsed.data };
}

export const newsletterSchema = z.object({
  email: z.string().max(LIMITS.email).transform(clean).pipe(z.email()),
  consent: z.enum(['checkbox', 'notice']),
  source: z.enum(['footer', 'blog']),
  website: z.string().max(200).optional().default(''),
});
export type NewsletterPayload = z.infer<typeof newsletterSchema>;
