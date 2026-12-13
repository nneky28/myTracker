"use client";

import React, { useEffect, useState } from "react";
import { Download, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function PwaRegister() {
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    return () => window.removeEventListener("beforeinstallprompt", onBeforeInstall);
  }, []);

  if (!installEvent || dismissed) return null;

  const handleInstall = async () => {
    await installEvent.prompt();
    await installEvent.userChoice;
    setInstallEvent(null);
  };

  return (
    <div className="fixed bottom-20 right-4 z-40 flex items-center gap-2.5 rounded-2xl border border-[#CFE0D0] bg-white px-4 py-3 shadow-soft lg:bottom-6">
      <div className="text-[12px]">
        <p className="font-semibold text-forest">Install MyFit Companion</p>
        <p className="text-[11px] text-muted">Quick offline access from your home screen</p>
      </div>
      <button
        onClick={handleInstall}
        className="inline-flex items-center gap-1 rounded-xl bg-forest px-3 py-1.5 text-[11px] font-semibold text-white"
      >
        <Download size={13} /> Install
      </button>
      <button
        onClick={() => setDismissed(true)}
        aria-label="Dismiss install prompt"
        className="text-muted hover:text-ink"
      >
        <X size={14} />
      </button>
    </div>
  );
}
