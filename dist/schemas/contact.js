"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.contactSchema = void 0;
const zod_1 = require("zod");
/**
 * Server-side validation for the contact form.
 * Kept in sync with frontend/src/lib/contact-schema.ts.
 */
exports.contactSchema = zod_1.z.object({
    name: zod_1.z.string().trim().min(2).max(100),
    email: zod_1.z.string().trim().email().max(254),
    subject: zod_1.z.string().trim().min(3).max(150),
    message: zod_1.z.string().trim().min(10).max(4000),
    /**
     * Honeypot field — must be empty for genuine submissions.
     * Deliberately permissive here (length-capped only) so the route can
     * detect a filled honeypot and silently drop the message; a max(0)
     * rule would reject it in validation before that check could run.
     */
    website: zod_1.z.string().max(200).optional(),
});
