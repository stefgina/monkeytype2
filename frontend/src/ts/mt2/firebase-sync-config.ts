import type { FirebaseOptions } from "firebase/app";

/**
 * Public Firebase web client config for monkeytype2 multi-machine sync.
 * Security is enforced by Firestore Security Rules (`request.auth.uid == userId`)
 * and Firebase Auth Authorized Domains (`monkeytype2.com`, `localhost`).
 */
export const MT2_FIREBASE_CONFIG: FirebaseOptions = {
  apiKey: "",
  authDomain: "",
  projectId: "",
  appId: "",
};

export function isMt2CloudConfigured(): boolean {
  return (
    typeof MT2_FIREBASE_CONFIG.apiKey === "string" &&
    MT2_FIREBASE_CONFIG.apiKey.trim().length > 0 &&
    typeof MT2_FIREBASE_CONFIG.projectId === "string" &&
    MT2_FIREBASE_CONFIG.projectId.trim().length > 0
  );
}
