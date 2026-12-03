import type { FirebaseOptions } from "firebase/app";

/**
 * Public Firebase web client config for monkeytype2 multi-machine sync & analytics.
 * Security is enforced by Firestore Security Rules (`request.auth.uid == userId`)
 * and Firebase Auth Authorized Domains (`monkeytype2.com`, `www.monkeytype2.com`, `localhost`).
 */
export const MT2_FIREBASE_CONFIG: FirebaseOptions = {
  apiKey: "AIzaSyAS8cbtQ6Qfj3OZLd515l-tLRRRWBtUbEk",
  authDomain: "monkeytype2-ca2ae.firebaseapp.com",
  projectId: "monkeytype2-ca2ae",
  storageBucket: "monkeytype2-ca2ae.firebasestorage.app",
  messagingSenderId: "25926877839",
  appId: "1:25926877839:web:02c725b68d4eccd7bb26fa",
  measurementId: "G-ZHSL8YH1P5",
};

export function isMt2CloudConfigured(): boolean {
  return (
    typeof MT2_FIREBASE_CONFIG.apiKey === "string" &&
    MT2_FIREBASE_CONFIG.apiKey.trim().length > 0 &&
    typeof MT2_FIREBASE_CONFIG.projectId === "string" &&
    MT2_FIREBASE_CONFIG.projectId.trim().length > 0
  );
}
