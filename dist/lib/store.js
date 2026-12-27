"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.saveMessageLocally = saveMessageLocally;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const dataDir = path_1.default.join(__dirname, "..", "..", "data");
const dataFile = path_1.default.join(dataDir, "messages.json");
/**
 * Local JSON persistence used when no email/Firebase destination is
 * configured. Messages are genuinely written to disk here (backend/data/,
 * gitignored) — delivery is never faked.
 */
function saveMessageLocally(message) {
    fs_1.default.mkdirSync(dataDir, { recursive: true });
    let messages = [];
    if (fs_1.default.existsSync(dataFile)) {
        try {
            const raw = fs_1.default.readFileSync(dataFile, "utf-8");
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed))
                messages = parsed;
        }
        catch {
            messages = [];
        }
    }
    messages.push(message);
    fs_1.default.writeFileSync(dataFile, JSON.stringify(messages, null, 2), "utf-8");
    return message;
}
