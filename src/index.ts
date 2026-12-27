import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import contactRouter from "./routes/contact";

const app = express();
const port = Number(process.env.PORT ?? 4000);

const allowedOrigins = (process.env.FRONTEND_URL ?? "http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.disable("x-powered-by");
app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      // Allow same-origin tools (curl, health checks) and configured frontends.
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`Origin ${origin} is not allowed by CORS`));
      }
    },
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type"],
  }),
);
app.use(express.json({ limit: "32kb" }));

app.get("/api/health", (_req, res) => {
  res.json({ success: true, status: "ok", service: "muntasir-codes-backend", time: new Date().toISOString() });
});

app.use("/api/contact", contactRouter);

app.use((_req, res) => {
  res.status(404).json({ success: false, message: "Route not found." });
});

// Central error handler — never leak stack traces to clients.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error("[server] Unhandled error:", err);

  if (err instanceof SyntaxError) {
    res.status(400).json({ success: false, message: "Invalid JSON in request body." });
    return;
  }

  const bodyError = err as Error & { type?: string };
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
