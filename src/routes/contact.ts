import { Router, type Request, type Response } from "express";
import rateLimit from "express-rate-limit";
import { contactSchema, type StoredMessage } from "../schemas/contact";
import { saveMessageLocally } from "../lib/store";
import { isMailerConfigured, sendContactEmail } from "../lib/mailer";
import { saveMessageToFirestore } from "../lib/firebase";

const router = Router();

const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 5,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many messages sent. Please wait a few minutes and try again.",
  },
});

router.post("/", contactLimiter, async (req: Request, res: Response) => {
  const parsed = contactSchema.safeParse(req.body);

  if (!parsed.success) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0]?.toString() ?? "form";
      (fieldErrors[field] ??= []).push(issue.message);
    }
    const firstMessage = parsed.error.issues[0]?.message ?? "Please check the form and try again.";
    res.status(400).json({
      success: false,
      message: `Validation failed: ${firstMessage}`,
      errors: fieldErrors,
    });
    return;
  }

  const { name, email, subject, message, website } = parsed.data;

  // Honeypot tripped: accept silently, store nothing (bot behaviour).
  if (website) {
    res.status(200).json({ success: true, message: "Message received. Thank you!" });
    return;
  }

  const stored: StoredMessage = {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`,
    name,
    email,
    subject,
    message,
    receivedAt: new Date().toISOString(),
    deliveredVia: [],
  };

  try {
    if (await saveMessageToFirestore(stored)) stored.deliveredVia.push("firestore");
  } catch {
    // saveMessageToFirestore logs its own errors and never throws.
  }

  if (isMailerConfigured()) {
    try {
      await sendContactEmail(stored);
      stored.deliveredVia.push("email");
    } catch (error) {
      console.error("[mail] Failed to send contact email:", error);
    }
  }

  try {
    stored.deliveredVia.push("local-store");
    saveMessageLocally(stored);
  } catch (error) {
    console.error("[store] Failed to persist contact message:", error);
    res.status(500).json({ success: false, message: "Failed to save your message. Please email directly instead." });
    return;
  }

  res.status(201).json({
    success: true,
    message: "Message received successfully. Thank you — I will reply soon.",
  });
});

export default router;
