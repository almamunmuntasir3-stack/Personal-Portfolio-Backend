import { z } from "zod";

/**
 * Server-side validation for the contact form.
 * Kept in sync with frontend/src/lib/contact-schema.ts.
 */
export const contactSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  subject: z.string().trim().min(3).max(150),
  message: z.string().trim().min(10).max(4000),
  /**
   * Honeypot field — must be empty for genuine submissions.
   * Deliberately permissive here (length-capped only) so the route can
   * detect a filled honeypot and silently drop the message; a max(0)
   * rule would reject it in validation before that check could run.
   */
  website: z.string().max(200).optional(),
});

export type ContactPayload = z.infer<typeof contactSchema>;

export interface StoredMessage extends ContactPayload {
  id: string;
  receivedAt: string;
  deliveredVia: string[];
}
