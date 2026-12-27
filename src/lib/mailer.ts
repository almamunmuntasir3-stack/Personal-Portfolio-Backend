import nodemailer from "nodemailer";
import type { StoredMessage } from "../schemas/contact";

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function isMailerConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST && process.env.MAIL_TO);
}

/** Sends the contact message by email. Only called when SMTP env vars exist. */
export async function sendContactEmail(message: StoredMessage): Promise<void> {
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS ?? "" }
      : undefined,
  });

  await transporter.sendMail({
    from: process.env.MAIL_FROM ?? process.env.SMTP_USER ?? "no-reply@muntasircodes.local",
    to: process.env.MAIL_TO,
    replyTo: message.email,
    subject: `[Muntasir Codes] ${message.subject}`,
    text: `New contact message\n\nName: ${message.name}\nEmail: ${message.email}\nSubject: ${message.subject}\n\n${message.message}`,
    html: `<h2>New contact message</h2>
      <p><strong>Name:</strong> ${escapeHtml(message.name)}</p>
      <p><strong>Email:</strong> ${escapeHtml(message.email)}</p>
      <p><strong>Subject:</strong> ${escapeHtml(message.subject)}</p>
      <p>${escapeHtml(message.message).replaceAll("\n", "<br />")}</p>`,
  });
}
