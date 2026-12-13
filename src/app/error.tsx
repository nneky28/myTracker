"use client";

import React from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-4 text-ink">
      <div className="w-full max-w-md rounded-[24px] border border-line bg-white p-7 text-center shadow-soft">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FDF4F4] text-[#9A3C3C]">
          <AlertTriangle size={22} />
        </div>
        <h1 className="mt-4 text-[19px] font-semibold">Something went gently off track</h1>
        <p className="mt-2 text-[13px] leading-relaxed text-muted">
          Your saved wellness records are safe. Try refreshing this view to continue.
        </p>
        {error?.message && (
          <p className="mt-3 rounded-xl bg-canvas p-2.5 text-[11px] text-muted">{error.message}</p>
        )}
        <button
          onClick={reset}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-forest px-5 py-2.5 text-[13px] font-semibold text-white"
        >
          <RefreshCw size={14} /> Try again
        </button>
      </div>
    </main>
  );
}
