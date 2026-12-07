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
} from "lucide-react";
import { cn } from "@/lib/utils";
import { isAndroidApp, triggerHaptic } from "@/lib/android-bridge";
import { Button } from "./ui/button";

interface SidebarProps {
  children?: React.ReactNode;
}

export function Sidebar({ children }: SidebarProps) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [isOpen, setIsOpen] = useState(false);
  const [isApk, setIsApk] = useState(false);

  useEffect(() => {
    setIsApk(isAndroidApp());
  }, []);

  const menuItems = [
    { name: "Dashboard", shortName: "Home", href: "/dashboard", icon: LayoutDashboard },
    { name: "AI Chat", shortName: "Chat", href: "/chat", icon: MessageSquare },
    { name: "Resume Analyzer", shortName: "Resume", href: "/resume", icon: FileText },
    { name: "Interview Prep", shortName: "Prep", href: "/interview", icon: UserCheck },
    { name: "Study Planner", shortName: "Planner", href: "/planner", icon: Calendar },
  ];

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
        <div className="md:hidden flex items-center justify-between px-4 py-3 bg-zinc-950/95 border-b border-white/5 backdrop-blur-xl sticky top-0 z-40">
          <Link
            href="/dashboard"
            onClick={() => triggerHaptic("light")}
            className="flex items-center space-x-2.5"
          >
            <img src="/icon-192.png" alt="CampusAI Logo" className="h-7 w-7 rounded-lg object-cover" />
            <span className="font-bold text-lg tracking-wider bg-gradient-to-r from-violet-400 to-indigo-400 bg-clip-text text-transparent">
              CampusAI
            </span>
          </Link>
          <div className="flex items-center space-x-2">
            <div className="h-8 w-8 rounded-full bg-violet-600/30 flex items-center justify-center border border-violet-500/20 text-violet-300 font-semibold text-xs">
              {session?.user?.name ? session.user.name[0].toUpperCase() : "U"}
            </div>
            <button
              type="button"
              onClick={() => {
                triggerHaptic("medium");
                handleLogout();
              }}
              aria-label="Sign Out"
              className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-950/30 active:scale-95 transition"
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
            isApk ? "p-4 pb-24 md:p-10 md:pb-10" : "p-6 md:p-10"
          )}
        >
          {children}
        </div>
      </main>

      {/* Native-App Bottom Navigation Bar (Android APK only) */}
      {isApk && (
        <nav
          aria-label="App Navigation"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-zinc-950/95 backdrop-blur-xl border-t border-white/10 px-2 py-1.5 flex items-center justify-around shadow-2xl shadow-black/80"
        >
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => triggerHaptic("light")}
                className={cn(
                  "flex flex-col items-center justify-center py-1.5 px-3 rounded-xl text-[11px] font-medium transition-all active:scale-95",
                  isActive
                    ? "text-violet-400 bg-violet-600/15 border border-violet-500/20"
                    : "text-zinc-500 hover:text-zinc-200 border border-transparent"
                )}
              >
                <Icon className="h-5 w-5 mb-0.5 shrink-0" />
                <span>{item.shortName}</span>
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}
