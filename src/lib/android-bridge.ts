"use client";

export type HapticStyle = "light" | "medium" | "success" | "error";

export type ApkThemeId = "glass" | "spiderman" | "doomsday" | "gta6" | "violet";

export interface ApkThemeMeta {
  id: ApkThemeId;
  name: string;
  tagline: string;
  primaryHex: string;
  secondaryHex: string;
  badgeText: string;
  bgImage: string;
  thumbImage: string;
}

export const APK_THEMES: ApkThemeMeta[] = [
  {
    id: "glass",
    name: "iPhone Glass",
    tagline: "Frosted Liquid Glass finish (Default)",
    primaryHex: "#E2E8F0",
    secondaryHex: "#60A5FA",
    badgeText: "Liquid Glass",
    bgImage: "/themes/glass-bg.webp",
    thumbImage: "/themes/glass-thumb.webp",
  },
  {
    id: "spiderman",
    name: "Spider-Man",
    tagline: "Crimson Red & Cobalt Web-Verse",
    primaryHex: "#EF4444",
    secondaryHex: "#3B82F6",
    badgeText: "Spidey",
    bgImage: "/themes/spiderman-bg.webp",
    thumbImage: "/themes/spiderman-thumb.webp",
  },
  {
    id: "doomsday",
    name: "Doomsday",
    tagline: "Doom Emerald & Brushed Titanium",
    primaryHex: "#10B981",
    secondaryHex: "#94A3B8",
    badgeText: "Doomsday",
    bgImage: "/themes/doomsday-bg.webp",
    thumbImage: "/themes/doomsday-thumb.webp",
  },
  {
    id: "gta6",
    name: "GTA 6",
    tagline: "Vice Neon Magenta & Cyber Cyan",
    primaryHex: "#EC4899",
    secondaryHex: "#06B6D4",
    badgeText: "Vice VI",
    bgImage: "/themes/gta6-bg.webp",
    thumbImage: "/themes/gta6-thumb.webp",
  },
  {
    id: "violet",
    name: "Campus Violet",
    tagline: "Classic CampusAI Obsidian Violet",
    primaryHex: "#8B5CF6",
    secondaryHex: "#6366F1",
    badgeText: "Classic",
    bgImage: "/themes/violet-bg.webp",
    thumbImage: "/themes/violet-thumb.webp",
  },
];

export const CREATOR_INFO = {
  name: "Prakash S",
  role: "Full-Stack & Mobile App Developer",
  github: "https://github.com/PRAKASH25804",
  portfolio: "https://prakash-portfolio-xi.vercel.app/",
  linkedin: "https://www.linkedin.com/in/prakash-s-a068b3374/",
};

const THEME_STORAGE_KEY = "campusai_apk_theme";
const HAPTICS_STORAGE_KEY = "campusai_apk_haptics";

declare global {
  interface Window {
    CampusBridge?: {
      retry?: () => void;
      haptic?: (style: string) => void;
      getTheme?: () => string;
      setTheme?: (themeId: string) => void;
      isHapticsEnabled?: () => boolean;
      setHapticsEnabled?: (enabled: boolean) => void;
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

export function getHapticsEnabled(): boolean {
  if (typeof window === "undefined") return true;
  try {
    if (typeof window.CampusBridge?.isHapticsEnabled === "function") {
      return Boolean(window.CampusBridge.isHapticsEnabled());
    }
    const stored = window.localStorage.getItem(HAPTICS_STORAGE_KEY);
    return stored === null ? true : stored === "true";
  } catch {
    return true;
  }
}

export function setHapticsEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(HAPTICS_STORAGE_KEY, String(enabled));
    window.CampusBridge?.setHapticsEnabled?.(enabled);
  } catch {
    // Ignore storage/bridge errors
  }
}

/**
 * Triggers native Android haptic feedback when running inside the APK.
 */
export function triggerHaptic(style: HapticStyle = "light"): void {
  if (typeof window === "undefined") return;
  try {
    if (!getHapticsEnabled()) return;
    window.CampusBridge?.haptic?.(style);
  } catch {
    // Ignore if bridge is unavailable
  }
}

export function isValidApkTheme(value: string | null | undefined): value is ApkThemeId {
  return APK_THEMES.some((t) => t.id === value);
}

export function getSavedApkTheme(): ApkThemeId {
  if (typeof window === "undefined") return "glass";
  try {
    const nativeTheme = window.CampusBridge?.getTheme?.();
    if (isValidApkTheme(nativeTheme)) return nativeTheme;
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (isValidApkTheme(stored)) return stored;
  } catch {
    // Ignore storage/bridge errors
  }
  return "glass";
}

export function applyApkTheme(themeId: ApkThemeId): void {
  if (typeof window === "undefined") return;
  try {
    document.documentElement.setAttribute("data-apk-theme", themeId);
    window.localStorage.setItem(THEME_STORAGE_KEY, themeId);
    window.CampusBridge?.setTheme?.(themeId);
    window.dispatchEvent(new CustomEvent("campusai-theme-change", { detail: themeId }));
  } catch {
    // Ignore storage/bridge errors
  }
}
