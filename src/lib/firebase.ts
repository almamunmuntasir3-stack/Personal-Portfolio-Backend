import type { StoredMessage } from "../schemas/contact";

/**
 * Optional Firebase/Firestore storage.
 *
 * Disabled automatically when no Firebase credentials are present in the
 * environment (see backend/.env.example). When configured — either
 * FIREBASE_SERVICE_ACCOUNT_JSON (one-line JSON service account) or the
 * FIREBASE_PROJECT_ID / FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY trio —
 * messages are written to the `contactMessages` Firestore collection.
 */

function isFirebaseConfigured(): boolean {
  return Boolean(
    process.env.FIREBASE_SERVICE_ACCOUNT_JSON ||
      (process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY),
  );
}

export async function saveMessageToFirestore(message: StoredMessage): Promise<boolean> {
  if (!isFirebaseConfigured()) return false;

  try {
    // Loaded lazily so the API starts instantly when Firebase is unused.
    const admin = (await import("firebase-admin")).default;

    if (!admin.apps.length) {
      if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
        const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON) as Record<string, string>;
        admin.initializeApp({ credential: admin.credential.cert(serviceAccount as never) });
      } else {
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
  } catch (error) {
    console.error("[firebase] Failed to save contact message:", error);
    return false;
  }
}
