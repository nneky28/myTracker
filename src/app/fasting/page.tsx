"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Info,
  Play,
  ShieldCheck,
  Square,
  Timer,
  Trash2,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useWellness } from "@/lib/store";

const FASTING_PRESETS = [
  {
    preset: "12:12",
    hours: 12,
    eatingHours: 12,
    title: "Gentle overnight",
    desc: "12h fast · 12h eating window — easy starting rhythm",
  },
  {
    preset: "14:10",
    hours: 14,
    eatingHours: 10,
    title: "Balanced daily",
    desc: "14h fast · 10h eating window — sustainable for most routines",
  },
  {
    preset: "16:8",
    hours: 16,
    eatingHours: 8,
    title: "Classic 16:8",
    desc: "16h fast · 8h eating window — popular structured window",
  },
  {
    preset: "18:6",
    hours: 18,
    eatingHours: 6,
    title: "Extended window",
    desc: "18h fast · 6h eating window — only if comfortable",
  },
];

function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function formatClockTime(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "—";
  return dt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function formatShortDate(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "—";
  return dt.toLocaleDateString([], { month: "short", day: "numeric" });
}

export default function FastingPage() {
  const { state, startFast, endFast, deleteFast } = useWellness();
  const [selectedPreset, setSelectedPreset] = useState("14:10");
  const [customHours, setCustomHours] = useState("15");
  const [nowMs, setNowMs] = useState(() => Date.now());

  const activeFast = useMemo(
    () => state.fastingSessions.find((f) => f.status === "active") ?? null,
    [state.fastingSessions]
  );

  useEffect(() => {
    if (!activeFast) return;
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [activeFast]);

  const elapsedSeconds = activeFast
    ? Math.max(0, Math.floor((nowMs - new Date(activeFast.startedAt).getTime()) / 1000))
    : 0;
  const plannedSeconds = activeFast ? activeFast.plannedHours * 3600 : 14 * 3600;
  const remainingSeconds = Math.max(0, plannedSeconds - elapsedSeconds);
  const progressPct = activeFast
    ? Math.min(100, Math.round((elapsedSeconds / Math.max(1, plannedSeconds)) * 100))
    : 0;

  const plannedEndIso = activeFast
    ? new Date(new Date(activeFast.startedAt).getTime() + plannedSeconds * 1000).toISOString()
    : null;

  const eatingWindowHours = activeFast ? Math.max(4, 24 - activeFast.plannedHours) : 10;

  // Completed session stats
  const stats = useMemo(() => {
    const completed = state.fastingSessions.filter((f) => f.status === "completed");
    let totalHours = 0;
    for (const s of completed) {
      if (s.endedAt) {
        const hrs = (new Date(s.endedAt).getTime() - new Date(s.startedAt).getTime()) / 3600000;
        totalHours += Math.max(0, hrs);
      } else {
        totalHours += s.plannedHours;
      }
    }
    return {
      completedCount: completed.length,
      avgHours: completed.length > 0 ? Math.round((totalHours / completed.length) * 10) / 10 : 0,
    };
  }, [state.fastingSessions]);

  const handleStartSelected = () => {
    if (selectedPreset === "custom") {
      const hrs = Math.min(24, Math.max(8, parseInt(customHours, 10) || 14));
      startFast(`custom (${hrs}h)`, hrs);
      return;
    }
    const found = FASTING_PRESETS.find((p) => p.preset === selectedPreset) ?? FASTING_PRESETS[1];
    startFast(found.preset, found.hours);
  };

  // SVG Ring geometry
  const radius = 84;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (progressPct / 100) * circumference;

  return (
    <AppShell
      title="Optional intermittent fasting"
      subtitle="A calm, zero-pressure timer. Fasting is optional and never required for weight or health goals."
    >
      {/* Safety & Philosophy Banner */}
      <div className="mb-6 flex items-start gap-3 rounded-2xl border border-[#DCE5D8] bg-[#F2F6F0] p-4 text-[12px] text-[#4C5C51]">
        <ShieldCheck size={18} className="mt-0.5 shrink-0 text-forest" />
        <p className="leading-relaxed">
          Listen to your body first. You can end or cancel any session without penalty. Fasting is
          not recommended during pregnancy, breastfeeding, or where medically inappropriate.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
        {/* Left: Live Timer / Start Session Card */}
        <div className="rounded-[26px] border border-line bg-white p-6 shadow-soft sm:p-8">
          {activeFast ? (
            <div className="flex flex-col items-center text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF0E8] px-3.5 py-1 text-[11px] font-semibold text-forest">
                <Timer size={13} /> Active fast · {activeFast.preset} ({activeFast.plannedHours}h)
              </span>

              {/* Circular Progress Ring */}
              <div className="relative mt-6 flex h-[212px] w-[212px] items-center justify-center">
                <svg className="h-full w-full -rotate-90" viewBox="0 0 200 200">
                  <circle
                    cx="100"
                    cy="100"
                    r={radius}
                    fill="none"
                    stroke="#EBF0E8"
                    strokeWidth="12"
                  />
                  <circle
                    cx="100"
                    cy="100"
                    r={radius}
                    fill="none"
                    stroke="#234C3B"
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    className="transition-all duration-500"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted">
                    Elapsed
                  </p>
                  <p className="mt-1 font-mono text-[30px] font-semibold tracking-tight text-ink">
                    {formatDuration(elapsedSeconds)}
                  </p>
                  <p className="mt-1 text-[11px] font-semibold text-forest">{progressPct}%</p>
                </div>
              </div>

              {/* Time Details Grid */}
              <div className="mt-6 grid w-full grid-cols-3 gap-2.5 rounded-2xl bg-[#F5F7F2] p-4">
                <div>
                  <p className="text-[10px] text-muted">Started</p>
                  <p className="mt-0.5 text-[13px] font-semibold text-ink">
                    {formatClockTime(activeFast.startedAt)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-muted">Goal end</p>
                  <p className="mt-0.5 text-[13px] font-semibold text-forest">
                    {plannedEndIso ? formatClockTime(plannedEndIso) : "—"}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-muted">Remaining</p>
                  <p className="mt-0.5 text-[13px] font-semibold text-ink">
                    {remainingSeconds === 0 ? "Goal met" : formatDuration(remainingSeconds)}
                  </p>
                </div>
              </div>

              <p className="mt-3 text-[11px] text-muted">
                Planned eating window after this fast: {eatingWindowHours} hours
              </p>

              <div className="mt-6 flex w-full flex-col gap-2.5 sm:flex-row">
                <button
                  onClick={() => endFast(activeFast.id, "completed")}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-forest py-3 text-[13px] font-semibold text-white transition hover:bg-[#1B3C2E]"
                >
                  <Square size={14} /> Complete fast
                </button>
                <button
                  onClick={() => endFast(activeFast.id, "cancelled")}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-line bg-canvas py-3 text-[13px] font-semibold text-muted transition hover:border-sage hover:text-ink"
                >
                  <XCircle size={15} /> Stop without penalty
                </button>
              </div>
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[12px] text-muted">Currently in eating window</p>
                  <h2 className="mt-0.5 text-[20px] font-semibold tracking-tight">
                    Choose a fasting schedule
                  </h2>
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EFF3EC] text-forest">
                  <Timer size={20} />
                </div>
              </div>

              <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                {FASTING_PRESETS.map((item) => {
                  const selected = selectedPreset === item.preset;
                  return (
                    <button
                      key={item.preset}
                      type="button"
                      onClick={() => setSelectedPreset(item.preset)}
                      className={`rounded-2xl border p-4 text-left transition ${
                        selected
                          ? "border-forest bg-[#EFF4EC]"
                          : "border-line bg-canvas/50 hover:border-sage"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[16px] font-semibold text-forest">{item.preset}</span>
                        <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-medium text-muted">
                          {item.hours}h fast
                        </span>
                      </div>
                      <p className="mt-1 text-[12px] font-semibold text-ink">{item.title}</p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{item.desc}</p>
                    </button>
                  );
                })}
              </div>

              {/* Custom Schedule Option */}
              <div
                onClick={() => setSelectedPreset("custom")}
                className={`mt-3 flex cursor-pointer items-center justify-between gap-3 rounded-2xl border p-4 transition ${
                  selectedPreset === "custom"
                    ? "border-forest bg-[#EFF4EC]"
                    : "border-line bg-canvas/40 hover:border-sage"
                }`}
              >
                <div>
                  <p className="text-[13px] font-semibold text-ink">Custom duration</p>
                  <p className="text-[11px] text-muted">Choose between 8 and 24 hours</p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="8"
                    max="24"
                    value={customHours}
                    onChange={(e) => {
                      setSelectedPreset("custom");
                      setCustomHours(e.target.value);
                    }}
                    className="w-20 rounded-xl border border-line bg-white px-3 py-1.5 text-center text-[13px] font-semibold"
                  />
                  <span className="text-[12px] text-muted">hrs</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleStartSelected}
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-forest py-3.5 text-[13px] font-semibold text-white transition hover:bg-[#1B3C2E]"
              >
                <Play size={15} /> Start {selectedPreset === "custom" ? `${customHours}h custom` : selectedPreset} fast
              </button>
            </div>
          )}
        </div>

        {/* Right: Stats + Session History */}
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-[22px] border border-line bg-white p-5 shadow-soft">
              <p className="text-[11px] text-muted">Completed sessions</p>
              <p className="mt-1 text-[26px] font-semibold tracking-tight text-forest">
                {stats.completedCount}
              </p>
            </div>
            <div className="rounded-[22px] border border-line bg-white p-5 shadow-soft">
              <p className="text-[11px] text-muted">Avg completed length</p>
              <p className="mt-1 text-[26px] font-semibold tracking-tight text-ink">
                {stats.avgHours > 0 ? `${stats.avgHours}h` : "—"}
              </p>
            </div>
          </div>

          <div className="rounded-[22px] border border-line bg-white p-5 shadow-soft sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-semibold">
                Session history ({state.fastingSessions.length})
              </h2>
              <Clock size={16} className="text-muted" />
            </div>

            {state.fastingSessions.length === 0 ? (
              <div className="mt-5 rounded-2xl border border-dashed border-line bg-canvas/50 p-6 text-center">
                <Info size={18} className="mx-auto text-muted" />
                <p className="mt-2 text-[13px] font-medium">No fasting sessions yet</p>
                <p className="mt-1 text-[12px] text-muted">
                  Start an optional session whenever it fits your day.
                </p>
              </div>
            ) : (
              <div className="mt-4 max-h-[380px] space-y-2.5 overflow-y-auto pr-1">
                {state.fastingSessions.map((session) => {
                  const actualHrs = session.endedAt
                    ? Math.round(
                        ((new Date(session.endedAt).getTime() -
                          new Date(session.startedAt).getTime()) /
                          3600000) *
                          10
                      ) / 10
                    : null;

                  return (
                    <div
                      key={session.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-canvas/50 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-[13px] font-semibold text-ink">
                            {session.preset} ({session.plannedHours}h goal)
                          </p>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${
                              session.status === "completed"
                                ? "bg-[#E8F2EA] text-forest"
                                : session.status === "active"
                                ? "bg-[#EEF4F5] text-[#4C7E84]"
                                : "bg-[#EFEFF1] text-muted"
                            }`}
                          >
                            {session.status === "completed" && <CheckCircle2 size={10} />}
                            {session.status}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-muted">
                          {formatShortDate(session.startedAt)} · {formatClockTime(session.startedAt)}
                          {session.endedAt ? ` → ${formatClockTime(session.endedAt)}` : ""}
                          {actualHrs !== null ? ` · ${actualHrs}h actual` : ""}
                        </p>
                      </div>
                      <button
                        onClick={() => deleteFast(session.id)}
                        aria-label="Delete fasting session"
                        className="rounded-lg p-1.5 text-muted hover:bg-[#FDF0F0] hover:text-[#A44A4A]"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
