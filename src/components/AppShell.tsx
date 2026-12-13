"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Apple,
  CalendarDays,
  Compass,
  Home,
  Leaf,
  Settings,
  Sparkles,
  Target,
  Timer,
  TrendingUp,
  User,
} from "lucide-react";
import { useWellness } from "@/lib/store";
import { formatReadableDate } from "@/lib/nutrition-engine";

const DESKTOP_NAV = [
  { href: "/", label: "Overview", icon: Home },
  { href: "/nutrition", label: "Nutrition", icon: Apple },
  { href: "/activity", label: "Activity", icon: Activity },
  { href: "/progress", label: "Progress", icon: TrendingUp },
  { href: "/goals", label: "Goals", icon: Target },
  { href: "/settings", label: "Settings", icon: Settings },
];

const MOBILE_NAV = [
  { href: "/", label: "Home", icon: Home },
  { href: "/nutrition", label: "Food", icon: Apple },
  { href: "/activity", label: "Activity", icon: Activity },
  { href: "/progress", label: "Progress", icon: TrendingUp },
  { href: "/settings", label: "Profile", icon: User },
];

interface AppShellProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}

export function AppShell({ title, subtitle, action, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { state, hydrated, today, auth, syncStatus, pendingSyncCount, toastMessage } = useWellness();
  const initial = (state.profile.displayName || "M").trim().charAt(0).toUpperCase();

  useEffect(() => {
    if (!hydrated || auth.authLoading) return;
    if (auth.isSupabaseReady && !auth.userId) {
      router.replace("/welcome");
      return;
    }
    if (!state.profile.onboardingCompleted && pathname !== "/onboarding") {
      router.replace("/onboarding");
    }
  }, [
    hydrated,
    auth.authLoading,
    auth.isSupabaseReady,
    auth.userId,
    state.profile.onboardingCompleted,
    pathname,
    router,
  ]);

  if (
    !hydrated ||
    auth.authLoading ||
    (auth.isSupabaseReady && !auth.userId) ||
    (!state.profile.onboardingCompleted && pathname !== "/onboarding")
  ) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 text-ink">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-forest text-white shadow-soft">
          <Leaf size={22} />
        </div>
        <p className="mt-4 text-[13px] font-medium text-muted">Loading your wellness space...</p>
      </div>
    );
  }

  const syncLabel =
    syncStatus === "syncing"
      ? "Syncing..."
      : syncStatus === "synced"
      ? "Cloud synced"
      : syncStatus === "offline_queued"
      ? `Offline (${pendingSyncCount} queued)`
      : syncStatus === "error"
      ? "Sync retry pending"
      : "Local PWA mode";

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-canvas text-ink">
      <div className="mx-auto flex min-h-screen max-w-[1440px]">
        {/* Desktop Sidebar */}
        <aside className="hidden w-[248px] shrink-0 flex-col border-r border-line bg-[#FBFBF7] px-5 py-7 lg:flex">
          <Link href="/" className="mb-10 flex items-center gap-3 px-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-forest text-white">
              <Leaf size={20} />
            </div>
            <div>
              <p className="text-[16px] font-semibold tracking-tight text-ink">
                myfit<span className="text-forest">.</span>
              </p>
              <p className="text-[10px] tracking-[0.18em] text-muted">COMPANION</p>
            </div>
          </Link>

          <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#9AA49A]">
            Workspace
          </p>
          <nav className="space-y-1" aria-label="Primary navigation">
            {DESKTOP_NAV.map(({ href, label, icon: Icon }) => {
              const active = pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] transition ${
                    active
                      ? "bg-[#EAF0E8] font-semibold text-forest"
                      : "text-[#6D7970] hover:bg-[#F1F3ED] hover:text-ink"
                  }`}
                >
                  <Icon size={17} />
                  <span>{label}</span>
                  {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-forest" />}
                </Link>
              );
            })}
          </nav>

          <p className="mb-3 mt-8 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#9AA49A]">
            Wellness tools
          </p>
          {state.profile.fastingEnabled && (
            <Link
              href="/fasting"
              className={`mb-1 flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] transition ${
                pathname === "/fasting"
                  ? "bg-[#EAF0E8] font-semibold text-forest"
                  : "text-[#6D7970] hover:bg-[#F1F3ED] hover:text-ink"
              }`}
            >
              <Timer size={17} />
              <span>Fasting timer</span>
              {pathname === "/fasting" && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-forest" />}
            </Link>
          )}
          <Link
            href="/planner"
            className={`mb-1 flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] transition ${
              pathname === "/planner"
                ? "bg-[#EAF0E8] font-semibold text-forest"
                : "text-[#6D7970] hover:bg-[#F1F3ED] hover:text-ink"
            }`}
          >
            <CalendarDays size={17} />
            <span>Meal planner</span>
            {pathname === "/planner" && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-forest" />}
          </Link>
          <Link
            href="/onboarding"
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] transition ${
              pathname === "/onboarding"
                ? "bg-[#EAF0E8] font-semibold text-forest"
                : "text-[#6D7970] hover:bg-[#F1F3ED] hover:text-ink"
            }`}
          >
            <Compass size={17} />
            <span>Personalise targets</span>
          </Link>

          <div className="mt-auto rounded-2xl bg-[#EFF3EC] p-4">
            <div className="mb-2.5 flex h-8 w-8 items-center justify-center rounded-xl bg-white text-forest">
              <Sparkles size={15} />
            </div>
            <p className="text-[12px] font-semibold text-forest">Your wellness, your pace.</p>
            <p className="mt-1 text-[11px] leading-relaxed text-[#6E7C71]">
              Steady, informed habits matter more than perfection.
            </p>
          </div>

          <div className="mt-4 flex items-center justify-between px-2 text-[11px] text-muted">
            <span>{syncLabel}</span>
            <Link href="/welcome" className="font-medium text-forest hover:underline">
              {auth.userEmail ? "Account" : "Sign in"}
            </Link>
          </div>
        </aside>

        {/* Main Content */}
        <section className="min-w-0 flex-1 px-4 pb-28 pt-4 sm:px-7 lg:px-10 lg:pb-12 lg:pt-8">
          <header className="mb-5 flex items-center justify-between gap-3 lg:mb-7">
            <div className="flex items-center gap-2.5 lg:hidden">
              <Link href="/" className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest text-white">
                  <Leaf size={18} />
                </div>
                <span className="text-[16px] font-semibold tracking-tight">
                  myfit<span className="text-forest">.</span>
                </span>
              </Link>
            </div>

            <div className="hidden lg:block">
              <p className="text-[12px] text-muted">{formatReadableDate(today)}</p>
              <h1 className="mt-0.5 text-[24px] font-semibold tracking-[-0.03em] text-ink">
                {title}
              </h1>
              {subtitle && <p className="mt-1 text-[12px] text-muted">{subtitle}</p>}
            </div>

            <div className="flex items-center gap-2.5">
              {action && <div className="hidden lg:flex lg:items-center lg:gap-2">{action}</div>}
              <Link
                href="/settings"
                className="flex items-center gap-2 rounded-full border border-line bg-white py-1.5 pl-1.5 pr-3 transition hover:border-sage"
                aria-label="Profile and settings"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#E7EDE4] text-[11px] font-semibold text-forest">
                  {initial}
                </span>
                <span className="hidden text-[12px] font-medium text-ink sm:block">
                  {state.profile.displayName || "Profile"}
                </span>
              </Link>
            </div>
          </header>

          {/* Mobile Page Heading + Actions */}
          <div className="mb-5 lg:hidden">
            <p className="text-[11px] text-muted">{formatReadableDate(today)}</p>
            <h1 className="mt-0.5 text-[22px] font-semibold leading-tight tracking-[-0.03em] text-ink">
              {title}
            </h1>
            {subtitle && <p className="mt-1 text-[12px] leading-relaxed text-muted">{subtitle}</p>}
            {action && <div className="mt-3 flex flex-wrap gap-2">{action}</div>}
          </div>

          {/* Gentle Onboarding Banner */}
          {!state.profile.onboardingCompleted && pathname === "/" && (
            <div className="mb-6 flex flex-col justify-between gap-3 rounded-2xl border border-[#D8E3D5] bg-[#EFF4EC] p-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-[13px] font-semibold text-forest">
                  Personalise your nutrition & weight targets
                </p>
                <p className="mt-0.5 text-[12px] text-[#5B6B5F]">
                  Complete the quick 7-step setup to calculate your estimated BMR, daily energy range,
                  and hydration target.
                </p>
              </div>
              <Link
                href="/onboarding"
                className="inline-flex shrink-0 items-center justify-center rounded-xl bg-forest px-4 py-2 text-[12px] font-semibold text-white transition hover:bg-[#1C3E30]"
              >
                Start setup
              </Link>
            </div>
          )}

          {children}

          <footer className="mt-10 flex items-center justify-between border-t border-line pt-5 text-[11px] text-[#8F9990]">
            <span>MyFit Companion · Your wellness, your pace.</span>
            <span className="hidden sm:block">Estimates are for guidance, not medical advice.</span>
          </footer>
        </section>
      </div>

      {/* Subtle Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-forest px-4 py-2 text-[12px] font-medium text-white shadow-soft lg:bottom-6"
        >
          {toastMessage}
        </div>
      )}

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-line bg-[#FBFBF8]/95 px-2 pb-[max(0.6rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur lg:hidden"
      >
        {MOBILE_NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={`flex min-w-[60px] flex-col items-center gap-0.5 rounded-2xl px-2.5 py-1.5 text-[10px] transition ${
                active ? "bg-[#EAF0E8] font-semibold text-forest" : "text-muted"
              }`}
            >
              <Icon size={19} />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
