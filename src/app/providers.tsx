"use client";

import { SessionProvider } from "next-auth/react";
import React from "react";
import { ToastProvider } from "@/components/ui/toast";
import { ApkShell } from "@/components/apk-shell";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <ToastProvider>
        {children}
        <ApkShell />
      </ToastProvider>
    </SessionProvider>
  );
}
