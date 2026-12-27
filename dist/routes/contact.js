"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const contact_1 = require("../schemas/contact");
const store_1 = require("../lib/store");
const mailer_1 = require("../lib/mailer");
const firebase_1 = require("../lib/firebase");
const router = (0, express_1.Router)();
const contactLimiter = (0, express_rate_limit_1.default)({
    windowMs: 15 * 60 * 1000, // 15 minutes
    limit: 5,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many messages sent. Please wait a few minutes and try again.",
    },
});
router.post("/", contactLimiter, async (req, res) => {
    const parsed = contact_1.contactSchema.safeParse(req.body);
    if (!parsed.success) {
        const fieldErrors = {};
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
    const stored = {
        id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`,
        name,
        email,
        subject,
        message,
        receivedAt: new Date().toISOString(),
        deliveredVia: [],
    };
    try {
        if (await (0, firebase_1.saveMessageToFirestore)(stored))
            stored.deliveredVia.push("firestore");
    }
    catch {
        // saveMessageToFirestore logs its own errors and never throws.
    }
    if ((0, mailer_1.isMailerConfigured)()) {
        try {
            await (0, mailer_1.sendContactEmail)(stored);
            stored.deliveredVia.push("email");
        }
        catch (error) {
            console.error("[mail] Failed to send contact email:", error);
        }
    }
    try {
        stored.deliveredVia.push("local-store");
        (0, store_1.saveMessageLocally)(stored);
    }
    catch (error) {
        console.error("[store] Failed to persist contact message:", error);
        res.status(500).json({ success: false, message: "Failed to save your message. Please email directly instead." });
        return;
    }
    res.status(201).json({
        success: true,
        message: "Message received successfully. Thank you — I will reply soon.",
    });
});
exports.default = router;
