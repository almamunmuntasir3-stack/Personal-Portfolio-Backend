"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.saveMessageToFirestore = saveMessageToFirestore;
/**
 * Optional Firebase/Firestore storage.
 *
 * Disabled automatically when no Firebase credentials are present in the
 * environment (see backend/.env.example). When configured — either
 * FIREBASE_SERVICE_ACCOUNT_JSON (one-line JSON service account) or the
 * FIREBASE_PROJECT_ID / FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY trio —
 * messages are written to the `contactMessages` Firestore collection.
 */
function isFirebaseConfigured() {
    return Boolean(process.env.FIREBASE_SERVICE_ACCOUNT_JSON ||
        (process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY));
}
async function saveMessageToFirestore(message) {
    if (!isFirebaseConfigured())
        return false;
    try {
        // Loaded lazily so the API starts instantly when Firebase is unused.
        const admin = (await Promise.resolve().then(() => __importStar(require("firebase-admin")))).default;
        if (!admin.apps.length) {
            if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
                const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
                admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
            }
            else {
                admin.initializeApp({
                    credential: admin.credential.cert({
                        projectId: process.env.FIREBASE_PROJECT_ID,
                        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
                        // Env vars often arrive with literal \n sequences.
                        privateKey: (process.env.FIREBASE_PRIVATE_KEY ?? "").replaceAll("\\n", "\n"),
                    }),
                });
            }
        }
        await admin.firestore().collection("contactMessages").add({ ...message });
        return true;
    }
    catch (error) {
        console.error("[firebase] Failed to save contact message:", error);
        return false;
    }
}
