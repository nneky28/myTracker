"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2, Leaf, ShieldCheck, Smartphone, Utensils } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase/client";

export default function WelcomePage() {
  const supabaseReady = isSupabaseConfigured();
  return (
    <main className="min-h-screen bg-canvas px-5 py-10 text-ink sm:px-8">
      <div className="mx-auto max-w-4xl">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-forest text-white">
              <Leaf size={20} />
            </div>
            <div>
              <p className="text-[16px] font-semibold tracking-tight">
                myfit<span className="text-forest">.</span>
              </p>
              <p className="text-[10px] tracking-[0.18em] text-muted">COMPANION</p>
            </div>
          </div>
          <Link
            href="/auth/sign-in"
            className="rounded-xl border border-line bg-white px-4 py-2 text-[12px] font-semibold text-forest hover:border-sage"
          >
            Sign in
          </Link>
        </header>

        <section className="mt-14 grid items-center gap-10 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF0E8] px-3 py-1 text-[11px] font-semibold text-forest">
              Personal wellness PWA
            </span>
            <h1 className="mt-4 text-[34px] font-semibold leading-[1.12] tracking-[-0.04em] sm:text-[42px]">
              Your wellness, your pace.
            </h1>
            <p className="mt-4 text-[15px] leading-relaxed text-[#55635A]">
              A calm, trustworthy companion for Nigerian & international meal tracking, hydration,
              weight trends, movement, sleep, and sustainable habits—without shame or noise.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/auth/sign-up"
                className="inline-flex items-center gap-2 rounded-xl bg-forest px-5 py-3 text-[13px] font-semibold text-white transition hover:bg-[#1B3C2E]"
              >
                Create account <ArrowRight size={15} />
              </Link>
              {supabaseReady ? (
                <Link
                  href="/auth/sign-in"
                  className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-5 py-3 text-[13px] font-semibold text-forest transition hover:border-sage"
                >
                  Sign in
                </Link>
              ) : (
                <Link
                  href="/onboarding"
                  className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-5 py-3 text-[13px] font-semibold text-forest transition hover:border-sage"
                >
                  Get started (Local mode)
                </Link>
              )}
            </div>
          </div>

          <div className="rounded-[24px] border border-line bg-white p-6 shadow-soft">
            <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-muted">
              Built for real daily life
            </p>
            <div className="mt-5 space-y-4">
              {[
                {
                  icon: Utensils,
                  title: "Nigerian & international food catalogue",
                  desc: "Log jollof rice, eba, egusi, moi moi, swallows, and everyday meals with wraps, ladles, and transparent gram equivalents.",
                },
                {
                  icon: ShieldCheck,
                  title: "Private by default",
                  desc: "Protected by Supabase Auth and Row Level Security, with full data export and instant offline PWA support.",
                },
                {
                  icon: Smartphone,
                  title: "Installable mobile-first PWA",
                  desc: "Add MyFit Companion to your phone home screen for one-handed meal, water, and weight check-ins.",
                },
              ].map(({ icon: Icon, title, desc }) => (
                <div key={title} className="flex gap-3.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EFF3EC] text-forest">
                    <Icon size={17} />
                  </div>
                  <div>
                    <p className="text-[13px] font-semibold text-ink">{title}</p>
                    <p className="mt-0.5 text-[12px] leading-relaxed text-muted">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-6 flex items-center gap-2 rounded-xl bg-[#F4F7F2] px-3.5 py-2.5 text-[11px] text-forest">
              <CheckCircle2 size={14} />
              <span>Deterministic nutrition calculations — honest about estimates.</span>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
