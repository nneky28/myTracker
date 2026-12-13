"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Leaf } from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { useWellness } from "@/lib/store";

export default function SignUpPage() {
  const router = useRouter();
  const { updateProfile } = useWellness();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const supabaseReady = isSupabaseConfigured();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!name.trim()) {
      setError("Please enter your name.");
      return;
    }
    if (!email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setError("Please choose a password of at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      updateProfile({ displayName: name.trim(), email: email.trim() });
      router.push("/onboarding");
      return;
    }

    setLoading(true);
    const { data, error: signUpErr } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name: name.trim() } },
    });
    setLoading(false);

    if (signUpErr) {
      setError(signUpErr.message);
      return;
    }

    updateProfile({ displayName: name.trim(), email: email.trim() });
    if (data.session) {
      router.push("/onboarding");
    } else {
      setSuccess("Account created! Please check your email to confirm your address before signing in.");
    }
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

        <h1 className="mt-6 text-[22px] font-semibold tracking-tight">Create your account</h1>
        <p className="mt-1 text-[13px] text-muted">
          Private by default. Your records belong to you.
        </p>

        {!supabaseReady && (
          <div className="mt-4 rounded-xl bg-[#F4F6F1] p-3 text-[12px] text-[#56645B]">
            Running in Local PWA mode — creating your profile here will take you straight into
            guided onboarding.
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-xl border border-[#EBCBCB] bg-[#FDF4F4] p-3 text-[12px] text-[#9A3C3C]">
            {error}
          </div>
        )}
        {success && (
          <div className="mt-4 rounded-xl border border-[#CFE0D0] bg-[#F1F7F1] p-3 text-[12px] text-forest">
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-[12px] font-medium">Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your first name"
              required
              className="w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-[13px] outline-none focus:border-forest"
            />
          </div>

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

          <div>
            <label className="mb-1.5 block text-[12px] font-medium">Password</label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                required
                className="w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 pr-10 text-[13px] outline-none focus:border-forest"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-[12px] font-medium">Confirm password</label>
            <input
              type={showPassword ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
              required
              className="w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-[13px] outline-none focus:border-forest"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-forest py-3 text-[13px] font-semibold text-white transition hover:bg-[#1B3C2E] disabled:opacity-60"
          >
            {loading ? "Creating account..." : "Continue to onboarding"}
          </button>
        </form>

        <p className="mt-6 text-center text-[12px] text-muted">
          Already have an account?{" "}
          <Link href="/auth/sign-in" className="font-semibold text-forest hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
