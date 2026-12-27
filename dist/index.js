"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const contact_1 = __importDefault(require("./routes/contact"));
const app = (0, express_1.default)();
const port = Number(process.env.PORT ?? 4000);
const allowedOrigins = (process.env.FRONTEND_URL ?? "http://localhost:3000")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
app.disable("x-powered-by");
app.use((0, helmet_1.default)());
app.use((0, cors_1.default)({
    origin(origin, callback) {
        // Allow same-origin tools (curl, health checks) and configured frontends.
        if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
        }
        else {
            callback(new Error(`Origin ${origin} is not allowed by CORS`));
        }
    },
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type"],
}));
app.use(express_1.default.json({ limit: "32kb" }));
app.get("/api/health", (_req, res) => {
    res.json({ success: true, status: "ok", service: "muntasir-codes-backend", time: new Date().toISOString() });
});
app.use("/api/contact", contact_1.default);
app.use((_req, res) => {
    res.status(404).json({ success: false, message: "Route not found." });
});
// Central error handler — never leak stack traces to clients.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err, _req, res, _next) => {
    console.error("[server] Unhandled error:", err);
    if (err instanceof SyntaxError) {
        res.status(400).json({ success: false, message: "Invalid JSON in request body." });
        return;
    }
    const bodyError = err;
    if (bodyError.type === "entity.too.large") {
        res.status(413).json({ success: false, message: "Request payload is too large." });
        return;
    }
    const status = err.message.includes("not allowed by CORS") ? 403 : 500;
    res.status(status).json({
        success: false,
        message: status === 403 ? "Request origin is not allowed." : "Something went wrong on the server.",
    });
});
app.listen(port, () => {
    console.log(`[server] Muntasir Codes backend listening on http://localhost:${port}`);
    console.log(`[server] CORS allowed origins: ${allowedOrigins.join(", ")}`);
});
