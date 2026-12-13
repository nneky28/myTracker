"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Leaf } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatus(null);

    const supabase = createClient();
    if (!supabase) {
      setError("Password recovery requires Supabase credentials in .env.local.");
      return;
    }

    setLoading(true);
    const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email);
    setLoading(false);

    if (resetErr) {
      setError(resetErr.message);
      return;
    }
    setStatus("If an account exists for that email, a password reset link has been sent.");
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10">
      <div className="w-full max-w-md rounded-[24px] border border-line bg-white p-7 shadow-soft">
        <Link href="/welcome" className="inline-flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest text-white">
            <Leaf size={18} />
          </div>
          <span className="text-[15px] font-semibold">
            myfit<span className="text-forest">.</span>
          </span>
        </Link>

        <h1 className="mt-6 text-[22px] font-semibold tracking-tight">Reset your password</h1>
        <p className="mt-1 text-[13px] text-muted">
          Enter your email and we will send you a secure recovery link.
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-[#EBCBCB] bg-[#FDF4F4] p-3 text-[12px] text-[#9A3C3C]">
            {error}
          </div>
        )}
        {status && (
          <div className="mt-4 rounded-xl border border-[#CFE0D0] bg-[#F1F7F1] p-3 text-[12px] text-forest">
            {status}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-[12px] font-medium">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              className="w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-[13px] outline-none focus:border-forest"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-forest py-3 text-[13px] font-semibold text-white transition hover:bg-[#1B3C2E] disabled:opacity-60"
          >
            {loading ? "Sending..." : "Send reset link"}
          </button>
        </form>

        <p className="mt-6 text-center text-[12px] text-muted">
          <Link href="/auth/sign-in" className="font-semibold text-forest hover:underline">
            Back to sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
