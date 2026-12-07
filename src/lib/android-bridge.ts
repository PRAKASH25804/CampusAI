"use client";

export type HapticStyle = "light" | "medium" | "success" | "error";

declare global {
  interface Window {
    CampusBridge?: {
      retry?: () => void;
      haptic?: (style: string) => void;
    };
  }
}

/**
 * Returns true only when running inside the CampusAI Android APK WebView.
 * Regular desktop and mobile browsers return false so the website UI stays unchanged.
 */
export function isAndroidApp(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.navigator.userAgent.includes("CampusAIAndroidApp") ||
    typeof window.CampusBridge !== "undefined"
  );
}

/**
 * Triggers native Android haptic feedback when running inside the APK.
 */
export function triggerHaptic(style: HapticStyle = "light"): void {
  if (typeof window === "undefined") return;
  try {
    window.CampusBridge?.haptic?.(style);
  } catch {
    // Ignore if bridge is unavailable
  }
}
