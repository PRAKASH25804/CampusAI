"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Palette,
  Check,
  X,
  ExternalLink,
  Globe,
  Info,
  MessageSquareHeart,
  Vibrate,
} from "lucide-react";
import {
  APK_THEMES,
  ApkThemeId,
  CREATOR_INFO,
  applyApkTheme,
  getHapticsEnabled,
  getSavedApkTheme,
  isAndroidApp,
  setHapticsEnabled,
  triggerHaptic,
} from "@/lib/android-bridge";

const SIDEBAR_ROUTES = [
  "/dashboard",
  "/chat",
  "/resume",
  "/interview",
  "/planner",
  "/feedback",
];

export function openApkThemePicker() {
  window.dispatchEvent(new CustomEvent("campusai-open-themes"));
}

export function openApkCreatorSheet() {
  window.dispatchEvent(new CustomEvent("campusai-open-creator"));
}

/**
 * APK-only global overlay for live AI-themed background wallpapers,
 * theme gallery sheet, haptic toggle, feedback shortcut, and subtle developer info.
 * Renders nothing on regular web browsers.
 */
export function ApkShell() {
  const pathname = usePathname();
  const [isApk, setIsApk] = useState(false);
  const [activeTheme, setActiveTheme] = useState<ApkThemeId>("glass");
  const [hapticsOn, setHapticsOn] = useState(true);
  const [showThemes, setShowThemes] = useState(false);
  const [showCreator, setShowCreator] = useState(false);

  useEffect(() => {
    const apk = isAndroidApp();
    setIsApk(apk);
    if (!apk) return;

    const initial = getSavedApkTheme();
    setActiveTheme(initial);
    applyApkTheme(initial);
    setHapticsOn(getHapticsEnabled());

    const onOpenThemes = () => {
      triggerHaptic("light");
      setShowCreator(false);
      setShowThemes(true);
    };
    const onOpenCreator = () => {
      triggerHaptic("light");
      setShowThemes(false);
      setShowCreator(true);
    };
    const onThemeSync = (e: Event) => {
      const detail = (e as CustomEvent<ApkThemeId>).detail;
      if (detail) setActiveTheme(detail);
    };

    window.addEventListener("campusai-open-themes", onOpenThemes);
    window.addEventListener("campusai-open-creator", onOpenCreator);
    window.addEventListener("campusai-theme-change", onThemeSync);
    return () => {
      window.removeEventListener("campusai-open-themes", onOpenThemes);
      window.removeEventListener("campusai-open-creator", onOpenCreator);
      window.removeEventListener("campusai-theme-change", onThemeSync);
    };
  }, []);

  if (!isApk) return null;

  const hasSidebar = SIDEBAR_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(route + "/")
  );
  const currentMeta = APK_THEMES.find((t) => t.id === activeTheme) || APK_THEMES[0];

  const handleSelectTheme = (id: ApkThemeId) => {
    setActiveTheme(id);
    applyApkTheme(id);
    triggerHaptic("success");
    setShowThemes(false);
  };

  const handleToggleHaptics = () => {
    const next = !hapticsOn;
    setHapticsOn(next);
    setHapticsEnabled(next);
    if (next) triggerHaptic("success");
  };

  return (
    <>
      {/* Full-Screen AI Theme Wallpaper Layer (behind frosted glass cards) */}
      <div className="fixed inset-0 pointer-events-none -z-20 overflow-hidden bg-[#070a10]">
        <AnimatePresence mode="wait">
          <motion.img
            key={currentMeta.id}
            src={currentMeta.bgImage}
            alt={currentMeta.name}
            initial={{ opacity: 0, scale: 1.04 }}
            animate={{ opacity: 0.72, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            className="h-full w-full object-cover"
          />
        </AnimatePresence>
        <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/35 to-black/70" />
      </div>

      {/* Floating iPhone-Glass pill for Landing / Login / Signup pages (no Sidebar) */}
      {!hasSidebar && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 320, damping: 26 }}
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-white/10 backdrop-blur-2xl border border-white/20 shadow-[0_8px_32px_rgba(0,0,0,0.45)]"
        >
          <button
            type="button"
            onClick={() => {
              triggerHaptic("light");
              setShowThemes(true);
            }}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-xs font-medium text-white active:scale-95 transition whitespace-nowrap"
          >
            <img
              src={currentMeta.thumbImage}
              alt={currentMeta.name}
              className="h-3.5 w-3.5 rounded-full object-cover ring-1 ring-white/40"
            />
            <span>{currentMeta.badgeText}</span>
          </button>

          <Link
            href="/feedback"
            onClick={() => triggerHaptic("light")}
            className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium text-zinc-200 hover:text-white active:scale-95 transition whitespace-nowrap"
          >
            <MessageSquareHeart className="h-3.5 w-3.5 text-amber-300" />
            <span>Feedback</span>
          </Link>

          <button
            type="button"
            onClick={() => {
              triggerHaptic("light");
              setShowCreator(true);
            }}
            aria-label="Developer Info"
            className="p-1.5 rounded-full text-zinc-300 hover:text-white hover:bg-white/10 active:scale-95 transition"
          >
            <Info className="h-3.5 w-3.5" />
          </button>
        </motion.div>
      )}

      {/* Animated Theme Switcher Bottom Sheet */}
      <AnimatePresence>
        {showThemes && (
          <div className="fixed inset-0 z-50 flex items-end justify-center p-3">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowThemes(false)}
              className="fixed inset-0 bg-black/65 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: 120, opacity: 0, scale: 0.96 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 120, opacity: 0, scale: 0.96 }}
              transition={{ type: "spring", stiffness: 360, damping: 30 }}
              className="relative z-10 w-full max-w-md rounded-3xl bg-zinc-900/90 backdrop-blur-2xl border border-white/20 p-5 shadow-[0_20px_60px_rgba(0,0,0,0.75)]"
            >
              <div className="w-10 h-1 rounded-full bg-white/25 mx-auto mb-4" />
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Palette className="h-5 w-5 text-white" />
                  <div>
                    <h3 className="text-base font-semibold text-white">App Themes &amp; Feel</h3>
                    <p className="text-xs text-zinc-400">AI wallpapers with CampusAI emblem</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic("light");
                    setShowThemes(false);
                  }}
                  className="p-1.5 rounded-full bg-white/10 text-zinc-300 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-2.5 max-h-[52vh] overflow-y-auto pr-0.5">
                {APK_THEMES.map((theme) => {
                  const selected = theme.id === activeTheme;
                  return (
                    <motion.button
                      key={theme.id}
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={() => handleSelectTheme(theme.id)}
                      className={`w-full flex items-center justify-between p-3 rounded-2xl border text-left transition ${
                        selected
                          ? "bg-white/15 border-white/35 shadow-lg"
                          : "bg-white/5 border-white/10 hover:bg-white/10"
                      }`}
                    >
                      <div className="flex items-center gap-3.5">
                        <img
                          src={theme.thumbImage}
                          alt={theme.name}
                          className="h-12 w-12 rounded-xl border border-white/25 object-cover shadow-md shrink-0"
                        />
                        <div>
                          <div className="text-sm font-semibold text-white">{theme.name}</div>
                          <div className="text-xs text-zinc-400">{theme.tagline}</div>
                        </div>
                      </div>
                      {selected && (
                        <span className="h-6 w-6 rounded-full bg-white text-zinc-950 flex items-center justify-center shrink-0">
                          <Check className="h-3.5 w-3.5 stroke-[3]" />
                        </span>
                      )}
                    </motion.button>
                  );
                })}
              </div>

              {/* Haptics Toggle + Quick Feedback Action */}
              <div className="mt-4 pt-3.5 border-t border-white/10 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleToggleHaptics}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-medium text-zinc-200 active:scale-95 transition"
                >
                  <Vibrate className={`h-4 w-4 ${hapticsOn ? "text-emerald-400" : "text-zinc-500"}`} />
                  <span>Haptics: {hapticsOn ? "ON" : "OFF"}</span>
                </button>

                <Link
                  href="/feedback"
                  onClick={() => {
                    triggerHaptic("light");
                    setShowThemes(false);
                  }}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-xs font-medium text-amber-300 active:scale-95 transition"
                >
                  <MessageSquareHeart className="h-4 w-4" />
                  <span>Give Feedback</span>
                </Link>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Clean Minimal Developer Info Modal */}
      <AnimatePresence>
        {showCreator && (
          <div className="fixed inset-0 z-50 flex items-end justify-center p-3">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowCreator(false)}
              className="fixed inset-0 bg-black/65 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: 120, opacity: 0, scale: 0.96 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 120, opacity: 0, scale: 0.96 }}
              transition={{ type: "spring", stiffness: 360, damping: 30 }}
              className="relative z-10 w-full max-w-md rounded-3xl bg-zinc-900/90 backdrop-blur-2xl border border-white/20 p-5 shadow-[0_20px_60px_rgba(0,0,0,0.75)]"
            >
              <div className="w-10 h-1 rounded-full bg-white/25 mx-auto mb-4" />
              <div className="flex items-start justify-between mb-5">
                <div className="flex items-center gap-3.5">
                  <div className="h-12 w-12 rounded-2xl border border-white/25 overflow-hidden bg-zinc-950 shrink-0 shadow-lg">
                    <img
                      src="/icon-192.png"
                      alt="CampusAI Logo"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                      Developer
                    </p>
                    <h3 className="text-lg font-bold text-white">{CREATOR_INFO.name}</h3>
                    <p className="text-xs text-zinc-400">{CREATOR_INFO.role}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic("light");
                    setShowCreator(false);
                  }}
                  className="p-1.5 rounded-full bg-white/10 text-zinc-300 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-2.5">
                <a
                  href={CREATOR_INFO.portfolio}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => triggerHaptic("medium")}
                  className="flex items-center justify-between p-3.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/20 transition active:scale-[0.98]"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-xl bg-sky-500/20 border border-sky-400/30 flex items-center justify-center text-sky-300">
                      <Globe className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-white">Portfolio Website</div>
                      <div className="text-xs text-zinc-400 truncate max-w-[210px]">
                        prakash-portfolio-xi.vercel.app
                      </div>
                    </div>
                  </div>
                  <ExternalLink className="h-4 w-4 text-zinc-400" />
                </a>

                <a
                  href={CREATOR_INFO.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => triggerHaptic("medium")}
                  className="flex items-center justify-between p-3.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/15 transition active:scale-[0.98]"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center text-white">
                      <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
                      </svg>
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-white">GitHub Profile</div>
                      <div className="text-xs text-zinc-400">@PRAKASH25804</div>
                    </div>
                  </div>
                  <ExternalLink className="h-4 w-4 text-zinc-400" />
                </a>

                <a
                  href={CREATOR_INFO.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => triggerHaptic("medium")}
                  className="flex items-center justify-between p-3.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/15 transition active:scale-[0.98]"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center text-blue-300">
                      <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                      </svg>
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-white">LinkedIn Profile</div>
                      <div className="text-xs text-zinc-400">Connect on LinkedIn</div>
                    </div>
                  </div>
                  <ExternalLink className="h-4 w-4 text-zinc-400" />
                </a>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
