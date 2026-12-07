"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import {
  LayoutDashboard,
  MessageSquare,
  FileText,
  UserCheck,
  Calendar,
  LogOut,
  Menu,
  X,
  GraduationCap,
  Palette,
  Info,
  MessageSquareHeart,
} from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { isAndroidApp, triggerHaptic } from "@/lib/android-bridge";
import { openApkCreatorSheet, openApkThemePicker } from "./apk-shell";
import { Button } from "./ui/button";

interface SidebarProps {
  children?: React.ReactNode;
}

export function Sidebar({ children }: SidebarProps) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [isOpen, setIsOpen] = useState(false);
  const [isApk, setIsApk] = useState(false);
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);

  useEffect(() => {
    const apk = isAndroidApp();
    setIsApk(apk);
    if (!apk || typeof window === "undefined") return;

    const baseHeight = window.innerHeight;
    const handleResize = () => {
      const currentHeight = window.visualViewport?.height ?? window.innerHeight;
      setIsKeyboardOpen(currentHeight < baseHeight * 0.78);
    };

    window.visualViewport?.addEventListener("resize", handleResize);
    window.addEventListener("resize", handleResize);
    return () => {
      window.visualViewport?.removeEventListener("resize", handleResize);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  const menuItems = [
    { name: "Dashboard", shortName: "Home", href: "/dashboard", icon: LayoutDashboard },
    { name: "AI Chat", shortName: "Chat", href: "/chat", icon: MessageSquare },
    { name: "Resume Analyzer", shortName: "Resume", href: "/resume", icon: FileText },
    { name: "Interview Prep", shortName: "Prep", href: "/interview", icon: UserCheck },
    { name: "Study Planner", shortName: "Planner", href: "/planner", icon: Calendar },
    { name: "Feedback", shortName: "Reviews", href: "/feedback", icon: MessageSquareHeart },
  ];

  const dockItems = menuItems.slice(0, 5);

  const handleLogout = () => {
    signOut({ callbackUrl: "/" });
  };

  const navLinks = (mobile = false) => (
    <nav className="flex flex-col space-y-1.5 mt-6">
      {menuItems.map((item) => {
        const Icon = item.icon;
        const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => mobile && setIsOpen(false)}
            className={cn(
              "flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200",
              isActive
                ? "bg-violet-600/20 text-violet-400 border border-violet-500/20"
                : "text-zinc-400 hover:text-white hover:bg-white/5 border border-transparent"
            )}
          >
            <Icon className="h-5 w-5 shrink-0" />
            <span>{item.name}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-zinc-950 text-zinc-100">
      {/* Mobile Top Bar */}
      {isApk ? (
        <div className="md:hidden flex items-center justify-between px-4 py-2.5 bg-white/5 border-b border-white/15 backdrop-blur-2xl sticky top-0 z-40 shadow-[inset_0_-1px_0_rgba(255,255,255,0.08)]">
          <Link
            href="/dashboard"
            onClick={() => triggerHaptic("light")}
            className="flex items-center space-x-2"
          >
            <img src="/icon-192.png" alt="CampusAI Logo" className="h-7 w-7 rounded-lg object-cover ring-1 ring-white/25" />
            <span className="font-bold text-base tracking-wide text-white">
              CampusAI
            </span>
          </Link>
          <div className="flex items-center space-x-1.5 shrink-0">
            <Link
              href="/feedback"
              onClick={() => triggerHaptic("light")}
              aria-label="Feedback"
              className={cn(
                "p-2 rounded-full border transition active:scale-95",
                pathname === "/feedback"
                  ? "bg-amber-400/20 border-amber-300/40 text-amber-300"
                  : "bg-white/10 border-white/20 text-zinc-100 hover:bg-white/15"
              )}
            >
              <MessageSquareHeart className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={openApkThemePicker}
              aria-label="Change Theme"
              className="p-2 rounded-full bg-white/10 border border-white/20 text-zinc-100 hover:bg-white/15 active:scale-95 transition"
            >
              <Palette className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={openApkCreatorSheet}
              aria-label="App Info"
              className="p-2 rounded-full bg-white/10 border border-white/20 text-zinc-100 hover:bg-white/15 active:scale-95 transition"
            >
              <Info className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic("medium");
                handleLogout();
              }}
              aria-label="Sign Out"
              className="p-2 rounded-full bg-rose-500/15 border border-rose-400/25 text-rose-300 active:scale-95 transition"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : (
        <div className="md:hidden flex items-center justify-between px-6 py-4 bg-zinc-900/40 border-b border-white/5 backdrop-blur-md sticky top-0 z-40">
          <Link href="/dashboard" className="flex items-center space-x-2">
            <GraduationCap className="h-6 w-6 text-violet-500" />
            <span className="font-bold text-lg tracking-wider bg-gradient-to-r from-violet-400 to-indigo-400 bg-clip-text text-transparent">
              CampusAI
            </span>
          </Link>
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="p-1 rounded-lg text-zinc-400 hover:bg-white/5 hover:text-white"
          >
            {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      )}

      {/* Mobile Sidebar Slideover (Website mobile browser only) */}
      {!isApk && isOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsOpen(false)} />
          <div className="relative flex-1 flex flex-col max-w-xs w-full bg-zinc-950 border-r border-white/5 p-6 z-10">
            <div className="flex items-center justify-between pb-6 border-b border-white/5">
              <Link href="/dashboard" className="flex items-center space-x-2">
                <GraduationCap className="h-6 w-6 text-violet-500" />
                <span className="font-bold text-lg tracking-wider bg-gradient-to-r from-violet-400 to-indigo-400 bg-clip-text text-transparent">
                  CampusAI
                </span>
              </Link>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-lg text-zinc-400 hover:bg-white/5 hover:text-white"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto">
              {navLinks(true)}
            </div>

            <div className="pt-6 border-t border-white/5">
              <div className="flex items-center space-x-3 mb-4 px-2">
                <div className="h-9 w-9 rounded-full bg-violet-600/30 flex items-center justify-center border border-violet-500/20 text-violet-400 font-semibold text-sm">
                  {session?.user?.name ? session.user.name[0].toUpperCase() : "U"}
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-sm font-semibold text-white truncate">{session?.user?.name || "Student"}</span>
                  <span className="text-xs text-zinc-500 truncate">{session?.user?.email}</span>
                </div>
              </div>
              <Button
                variant="ghost"
                onClick={handleLogout}
                className="w-full justify-start space-x-3 text-red-400 hover:text-red-300 hover:bg-red-950/20"
              >
                <LogOut className="h-5 w-5 shrink-0" />
                <span>Sign Out</span>
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 border-r border-white/5 bg-zinc-950/80 backdrop-blur-md p-6 h-screen sticky top-0 shrink-0">
        <div className="flex items-center space-x-2 pb-6 border-b border-white/5">
          <GraduationCap className="h-8 w-8 text-violet-500" />
          <span className="font-bold text-xl tracking-wider bg-gradient-to-r from-violet-400 to-indigo-400 bg-clip-text text-transparent">
            CampusAI
          </span>
        </div>

        <div className="flex-1 overflow-y-auto">
          {navLinks(false)}
        </div>

        <div className="pt-6 border-t border-white/5">
          <div className="flex items-center space-x-3 mb-4 px-2">
            <div className="h-10 w-10 rounded-full bg-violet-600/30 flex items-center justify-center border border-violet-500/20 text-violet-400 font-semibold text-base shrink-0">
              {session?.user?.name ? session.user.name[0].toUpperCase() : "U"}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-semibold text-white truncate">{session?.user?.name || "Student"}</span>
              <span className="text-xs text-zinc-500 truncate">{session?.user?.email}</span>
            </div>
          </div>
          <Button
            variant="ghost"
            onClick={handleLogout}
            className="w-full justify-start space-x-3 text-rose-400 hover:text-rose-300 hover:bg-rose-950/20 rounded-xl"
          >
            <LogOut className="h-5 w-5 shrink-0" />
            <span>Sign Out</span>
          </Button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-h-screen overflow-x-hidden relative">
        {/* Subtle Background Gradients */}
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-violet-500/5 blur-[120px] rounded-full pointer-events-none -z-10" />
        <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-indigo-500/5 blur-[120px] rounded-full pointer-events-none -z-10" />
        
        <div
          className={cn(
            "flex-1 z-10 max-w-7xl mx-auto w-full",
            isApk
              ? isKeyboardOpen
                ? "p-4 pb-6 md:p-10 md:pb-10"
                : "p-4 pb-28 md:p-10 md:pb-10"
              : "p-6 md:p-10"
          )}
        >
          {isApk ? (
            <motion.div
              key={pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
            >
              {children}
            </motion.div>
          ) : (
            children
          )}
        </div>
      </main>

      {/* Floating iPhone Liquid-Glass Dock (Android APK only, hidden while typing on keyboard) */}
      {isApk && !isKeyboardOpen && (
        <nav
          aria-label="App Navigation"
          className="md:hidden fixed bottom-3 left-3 right-3 z-40 rounded-3xl bg-white/10 backdrop-blur-2xl border border-white/20 px-1.5 py-1.5 flex items-center justify-around shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_12px_40px_rgba(0,0,0,0.6)]"
        >
          {dockItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => triggerHaptic("light")}
                className={cn(
                  "relative flex flex-col items-center justify-center py-1.5 px-3 rounded-2xl text-[11px] font-medium transition-colors active:scale-95",
                  isActive ? "text-white" : "text-zinc-300/75 hover:text-white"
                )}
              >
                {isActive && (
                  <motion.span
                    layoutId="apkLiquidDockPill"
                    transition={{ type: "spring", stiffness: 420, damping: 30 }}
                    className="absolute inset-0 rounded-2xl bg-white/20 border border-white/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.45)]"
                  />
                )}
                <Icon className="relative z-10 h-5 w-5 mb-0.5 shrink-0" />
                <span className="relative z-10">{item.shortName}</span>
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}
