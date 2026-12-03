import { logNamedAppAnalyticsEvent } from "../integrations/analytics";
import {
  isMt2CloudConfigured,
  MT2_FIREBASE_CONFIG,
} from "./firebase-sync-config";

const APP_NAME = "monkeytype2-sync";

export function trackMt2Event(
  eventName: string,
  params?: Record<string, string | number | boolean>,
): void {
  if (
    !isMt2CloudConfigured() ||
    typeof MT2_FIREBASE_CONFIG.measurementId !== "string" ||
    MT2_FIREBASE_CONFIG.measurementId.trim().length === 0
  ) {
    return;
  }
  void logNamedAppAnalyticsEvent(
    APP_NAME,
    MT2_FIREBASE_CONFIG,
    eventName,
    params,
  );
}

export function trackMt2PageView(page: string): void {
  trackMt2Event("page_view", {
    page_title: page,
    page_path: window.location.pathname,
  });
}
