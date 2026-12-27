import fs from "fs";
import path from "path";
import type { StoredMessage } from "../schemas/contact";

const dataDir = path.join(__dirname, "..", "..", "data");
const dataFile = path.join(dataDir, "messages.json");

/**
 * Local JSON persistence used when no email/Firebase destination is
 * configured. Messages are genuinely written to disk here (backend/data/,
 * gitignored) — delivery is never faked.
 */
export function saveMessageLocally(message: StoredMessage): StoredMessage {
  fs.mkdirSync(dataDir, { recursive: true });

  let messages: StoredMessage[] = [];
  if (fs.existsSync(dataFile)) {
    try {
      const raw = fs.readFileSync(dataFile, "utf-8");
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) messages = parsed as StoredMessage[];
    } catch {
      messages = [];
    }
  }

  messages.push(message);
  fs.writeFileSync(dataFile, JSON.stringify(messages, null, 2), "utf-8");
  return message;
}
