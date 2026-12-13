"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Leaf } from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const supabaseReady = isSupabaseConfigured();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      setError(
        "Supabase credentials are not configured in .env.local yet. You can continue using Local PWA mode right away."
      );
      return;
    }

    setLoading(true);
    const { error: authErr } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (authErr) {
      setError(authErr.message);
      return;
    }
    router.push("/");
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

        <h1 className="mt-6 text-[22px] font-semibold tracking-tight">Welcome back</h1>
        <p className="mt-1 text-[13px] text-muted">
          Sign in to access your private wellness records.
        </p>

        {!supabaseReady && (
          <div className="mt-4 rounded-xl bg-[#F4F6F1] p-3 text-[12px] text-[#56645B]">
            Supabase env vars are not set yet. Add them to <code>.env.local</code> for cloud sync,
            or{" "}
            <Link href="/" className="font-semibold text-forest underline">
              continue in Local mode
            </Link>
            .
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-xl border border-[#EBCBCB] bg-[#FDF4F4] p-3 text-[12px] text-[#9A3C3C]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-[12px] font-medium text-ink">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              className="w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-[13px] outline-none focus:border-forest"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-[12px] font-medium text-ink">Password</label>
              <Link
                href="/auth/forgot-password"
                className="text-[11px] font-medium text-forest hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
                className="w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 pr-10 text-[13px] outline-none focus:border-forest"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-forest py-3 text-[13px] font-semibold text-white transition hover:bg-[#1B3C2E] disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <p className="mt-6 text-center text-[12px] text-muted">
          New to MyFit Companion?{" "}
          <Link href="/auth/sign-up" className="font-semibold text-forest hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </main>
  );
}
