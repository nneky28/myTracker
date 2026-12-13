"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Activity, Moon, Play, Plus, Square, Timer, Trash2, XCircle } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useWellness } from "@/lib/store";
import {
  calculateSleepDurationMinutes,
  estimateWorkoutCalories,
} from "@/lib/nutrition-engine";
import type { WorkoutCategory, WorkoutExercise } from "@/types/wellness";

const WORKOUT_CATEGORIES: { value: WorkoutCategory; label: string }[] = [
  { value: "walking", label: "Walking" },
  { value: "running", label: "Running" },
  { value: "cycling", label: "Cycling" },
  { value: "strength", label: "Strength training" },
  { value: "home_workout", label: "Home workout" },
  { value: "yoga", label: "Yoga / Mobility" },
  { value: "dance", label: "Dance" },
  { value: "swimming", label: "Swimming" },
  { value: "sports", label: "Sports" },
  { value: "other", label: "Other movement" },
];

const FASTING_PRESETS = [
  { preset: "12:12", hours: 12, desc: "Gentle overnight 12h fast" },
  { preset: "14:10", hours: 14, desc: "Moderate 14h fast / 10h eating window" },
  { preset: "16:8", hours: 16, desc: "Classic 16h fast / 8h eating window" },
];

export default function ActivityPage() {
  const {
    state,
    today,
    addWorkout,
    deleteWorkout,
    startFast,
    endFast,
    deleteFast,
    addSleep,
    deleteSleep,
  } = useWellness();

  const [tab, setTab] = useState<"workouts" | "fasting" | "sleep">("workouts");

  // Workout form state
  const [wCategory, setWCategory] = useState<WorkoutCategory>("walking");
  const [wName, setWName] = useState("");
  const [wDuration, setWDuration] = useState("30");
  const [wIntensity, setWIntensity] = useState<"light" | "moderate" | "vigorous">("moderate");
  const [wDistance, setWDistance] = useState("");
  const [wSteps, setWSteps] = useState("");
  const [wNotes, setWNotes] = useState("");
  const [exName, setExName] = useState("");
  const [exSets, setExSets] = useState("3");
  const [exReps, setExReps] = useState("12");
  const [exercises, setExercises] = useState<WorkoutExercise[]>([]);

  // Fasting state
  const [customFastHours, setCustomFastHours] = useState("14");
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Sleep form state
  const [bedtime, setBedtime] = useState(`${today}T22:30`);
  const [wakeTime, setWakeTime] = useState(`${today}T06:30`);
  const [sleepQuality, setSleepQuality] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [sleepNote, setSleepNote] = useState("");

  const activeFast = state.fastingSessions.find((f) => f.status === "active");

  useEffect(() => {
    if (!activeFast) return;
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [activeFast]);

  const estCalories = useMemo(
    () =>
      estimateWorkoutCalories({
        category: wCategory,
        durationMinutes: parseInt(wDuration, 10) || 30,
        intensity: wIntensity,
        weightKg: state.profile.currentWeightKg,
      }),
    [wCategory, wDuration, wIntensity, state.profile.currentWeightKg]
  );

  const handleAddExercise = () => {
    if (!exName.trim()) return;
    setExercises((prev) => [
      ...prev,
      {
        id: `ex_${Date.now()}`,
        name: exName.trim(),
        sets: parseInt(exSets, 10) || undefined,
        reps: parseInt(exReps, 10) || undefined,
      },
    ]);
    setExName("");
  };

  const handleSaveWorkout = (e: React.FormEvent) => {
    e.preventDefault();
    const durationMinutes = Math.max(1, parseInt(wDuration, 10) || 30);
    const label =
      wName.trim() ||
      WORKOUT_CATEGORIES.find((c) => c.value === wCategory)?.label ||
      "Movement session";

    addWorkout({
      category: wCategory,
      name: label,
      loggedAt: new Date().toISOString(),
      localDate: today,
      durationMinutes,
      intensity: wIntensity,
      estimatedCaloriesKcal: estCalories,
      distanceKm: wDistance ? parseFloat(wDistance) : undefined,
      steps: wSteps ? parseInt(wSteps, 10) : undefined,
      exercises,
      notes: wNotes.trim() || undefined,
    });

    setWName("");
    setWDistance("");
    setWSteps("");
    setWNotes("");
    setExercises([]);
  };

  const handleSaveSleep = (e: React.FormEvent) => {
    e.preventDefault();
    const durationMinutes = calculateSleepDurationMinutes(bedtime, wakeTime);
    addSleep({
      bedtime,
      wakeTime,
      localDate: today,
      durationMinutes,
      quality: sleepQuality,
      note: sleepNote.trim() || undefined,
    });
    setSleepNote("");
  };

  const elapsedFastSeconds = activeFast
    ? Math.max(0, Math.floor((nowMs - new Date(activeFast.startedAt).getTime()) / 1000))
    : 0;
  const elapsedH = Math.floor(elapsedFastSeconds / 3600);
  const elapsedM = Math.floor((elapsedFastSeconds % 3600) / 60);
  const elapsedS = elapsedFastSeconds % 60;

  const avgSleepHours = useMemo(() => {
    if (state.sleepLogs.length === 0) return 0;
    const total = state.sleepLogs.reduce((s, l) => s + l.durationMinutes, 0);
    return Math.round((total / state.sleepLogs.length / 60) * 10) / 10;
  }, [state.sleepLogs]);

  return (
    <AppShell
      title="Activity, fasting & sleep"
      subtitle="Movement is for energy and wellbeing—never punishment or compensation for eating."
    >
      {/* Tabs */}
      <div className="no-scrollbar mb-5 flex gap-2 overflow-x-auto pb-1">
        {[
          { id: "workouts" as const, label: "Workouts", icon: Activity },
          { id: "fasting" as const, label: "Fasting", icon: Timer },
          { id: "sleep" as const, label: "Sleep", icon: Moon },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-[12px] font-semibold transition ${
              tab === id
                ? "bg-forest text-white"
                : "border border-line bg-white text-muted hover:border-sage hover:text-ink"
            }`}
          >
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      {/* TAB 1: WORKOUTS */}
      {tab === "workouts" && (
        <div className="grid gap-6 lg:grid-cols-[1.05fr_1fr]">
          <form
            onSubmit={handleSaveWorkout}
            className="rounded-[22px] border border-line bg-white p-5 shadow-soft sm:p-6"
          >
            <h2 className="text-[16px] font-semibold">Record a workout or walk</h2>
            <p className="mt-1 text-[12px] text-muted">
              Estimated exercise calories are shown for context and are not automatically added to
              your food allowance.
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-muted">Category</label>
                <select
                  value={wCategory}
                  onChange={(e) => setWCategory(e.target.value as WorkoutCategory)}
                  className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-[12px]"
                >
                  {WORKOUT_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-muted">
                  Session name (optional)
                </label>
                <input
                  value={wName}
                  onChange={(e) => setWName(e.target.value)}
                  placeholder="e.g. Evening neighbourhood walk"
                  className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-[12px]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-muted">
                  Duration (minutes)
                </label>
                <input
                  type="number"
                  min="1"
                  max="600"
                  value={wDuration}
                  onChange={(e) => setWDuration(e.target.value)}
                  className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-[12px]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-muted">Intensity</label>
                <select
                  value={wIntensity}
                  onChange={(e) =>
                    setWIntensity(e.target.value as "light" | "moderate" | "vigorous")
                  }
                  className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-[12px]"
                >
                  <option value="light">Light</option>
                  <option value="moderate">Moderate</option>
                  <option value="vigorous">Vigorous</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-muted">
                  Distance km (optional)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={wDistance}
                  onChange={(e) => setWDistance(e.target.value)}
                  placeholder="e.g. 3.5"
                  className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-[12px]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-muted">
                  Steps (optional)
                </label>
                <input
                  type="number"
                  min="0"
                  value={wSteps}
                  onChange={(e) => setWSteps(e.target.value)}
                  placeholder="e.g. 5000"
                  className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-[12px]"
                />
              </div>
            </div>

            {/* Optional exercises list */}
            <div className="mt-4 rounded-xl bg-[#F6F7F2] p-3.5">
              <p className="text-[11px] font-semibold text-ink">Optional exercises / sets</p>
              <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_70px_70px_auto]">
                <input
                  value={exName}
                  onChange={(e) => setExName(e.target.value)}
                  placeholder="Exercise (e.g. Squats)"
                  className="rounded-lg border border-line bg-white px-2.5 py-1.5 text-[12px]"
                />
                <input
                  type="number"
                  min="1"
                  value={exSets}
                  onChange={(e) => setExSets(e.target.value)}
                  placeholder="Sets"
                  className="rounded-lg border border-line bg-white px-2.5 py-1.5 text-[12px]"
                />
                <input
                  type="number"
                  min="1"
                  value={exReps}
                  onChange={(e) => setExReps(e.target.value)}
                  placeholder="Reps"
                  className="rounded-lg border border-line bg-white px-2.5 py-1.5 text-[12px]"
                />
                <button
                  type="button"
                  onClick={handleAddExercise}
                  className="rounded-lg bg-[#E4ECE1] px-3 py-1.5 text-[11px] font-semibold text-forest"
                >
                  <Plus size={14} className="inline" /> Add
                </button>
              </div>
              {exercises.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {exercises.map((ex) => (
                    <span
                      key={ex.id}
                      className="rounded-full bg-white px-2.5 py-1 text-[11px] text-ink"
                    >
                      {ex.name} ({ex.sets}×{ex.reps})
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-4 flex items-center justify-between rounded-xl bg-[#EFF4EC] px-3.5 py-2.5 text-[12px] text-forest">
              <span>Estimated energy burned (estimate)</span>
              <strong>~{estCalories} kcal</strong>
            </div>

            <button
              type="submit"
              className="mt-4 w-full rounded-xl bg-forest py-2.5 text-[13px] font-semibold text-white transition hover:bg-[#1B3C2E]"
            >
              Save workout
            </button>
          </form>

          {/* Workout History */}
          <div className="rounded-[22px] border border-line bg-white p-5 shadow-soft sm:p-6">
            <h2 className="text-[16px] font-semibold">Recent sessions ({state.workouts.length})</h2>
            <div className="mt-4 space-y-3">
              {state.workouts.length === 0 ? (
                <p className="py-6 text-center text-[13px] text-muted">
                  No workouts logged yet. Even a 10-minute walk counts.
                </p>
              ) : (
                state.workouts.map((wo) => (
                  <div
                    key={wo.id}
                    className="rounded-2xl border border-line bg-canvas/50 p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[14px] font-semibold text-ink">{wo.name}</p>
                        <p className="mt-0.5 text-[11px] text-muted">
                          {wo.localDate} · {wo.durationMinutes} min · {wo.intensity} · ~
                          {wo.estimatedCaloriesKcal} kcal (est.)
                        </p>
                      </div>
                      <button
                        onClick={() => deleteWorkout(wo.id)}
                        className="rounded-lg p-1.5 text-muted hover:text-[#A44A4A]"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    {wo.exercises.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {wo.exercises.map((ex) => (
                          <span
                            key={ex.id}
                            className="rounded-full border border-line bg-white px-2.5 py-0.5 text-[10px] text-muted"
                          >
                            {ex.name} {ex.sets && ex.reps ? `${ex.sets}×${ex.reps}` : ""}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: OPTIONAL FASTING */}
      {tab === "fasting" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-[22px] border border-line bg-white p-6 shadow-soft">
            <h2 className="text-[17px] font-semibold">Optional intermittent fasting</h2>
            <p className="mt-1 text-[12px] leading-relaxed text-muted">
              Fasting is completely optional and never required for weight goals. You can end or
              cancel a session at any time without penalty.
            </p>

            {activeFast ? (
              <div className="mt-6 rounded-2xl bg-forest p-6 text-center text-white">
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#C6D5C9]">
                  Active {activeFast.preset} session ({activeFast.plannedHours}h goal)
                </p>
                <p className="mt-3 font-mono text-[38px] font-semibold tracking-tight">
                  {String(elapsedH).padStart(2, "0")}:{String(elapsedM).padStart(2, "0")}:
                  {String(elapsedS).padStart(2, "0")}
                </p>
                <p className="mt-2 text-[11px] text-[#C6D5C9]">
                  Started {new Date(activeFast.startedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </p>
                <div className="mt-5 flex justify-center gap-3">
                  <button
                    onClick={() => endFast(activeFast.id, "completed")}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-[12px] font-semibold text-forest"
                  >
                    <Square size={13} /> Complete fast
                  </button>
                  <button
                    onClick={() => endFast(activeFast.id, "cancelled")}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-4 py-2 text-[12px] font-medium text-white"
                  >
                    <XCircle size={13} /> Stop without penalty
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-5 space-y-3">
                {FASTING_PRESETS.map((p) => (
                  <div
                    key={p.preset}
                    className="flex items-center justify-between rounded-2xl border border-line bg-canvas/50 p-4"
                  >
                    <div>
                      <p className="text-[14px] font-semibold">{p.preset}</p>
                      <p className="text-[11px] text-muted">{p.desc}</p>
                    </div>
                    <button
                      onClick={() => startFast(p.preset, p.hours)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-3.5 py-2 text-[12px] font-semibold text-white"
                    >
                      <Play size={13} /> Start
                    </button>
                  </div>
                ))}

                <div className="flex items-center gap-2 rounded-2xl border border-line p-3">
                  <input
                    type="number"
                    min="8"
                    max="24"
                    value={customFastHours}
                    onChange={(e) => setCustomFastHours(e.target.value)}
                    className="w-24 rounded-xl border border-line bg-canvas px-3 py-2 text-[12px]"
                  />
                  <span className="flex-1 text-[12px] text-muted">hours custom schedule</span>
                  <button
                    onClick={() =>
                      startFast("custom", Math.min(24, Math.max(8, parseInt(customFastHours, 10) || 14)))
                    }
                    className="rounded-xl border border-forest px-3.5 py-2 text-[12px] font-semibold text-forest"
                  >
                    Start custom
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-[22px] border border-line bg-white p-6 shadow-soft">
            <h2 className="text-[16px] font-semibold">Fasting history</h2>
            <div className="mt-4 space-y-2.5">
              {state.fastingSessions.length === 0 ? (
                <p className="py-6 text-center text-[13px] text-muted">No sessions recorded yet.</p>
              ) : (
                state.fastingSessions.map((f) => (
                  <div
                    key={f.id}
                    className="flex items-center justify-between rounded-xl border border-line bg-canvas/50 px-4 py-3"
                  >
                    <div>
                      <p className="text-[13px] font-semibold">
                        {f.preset} ({f.plannedHours}h) ·{" "}
                        <span className="capitalize text-forest">{f.status}</span>
                      </p>
                      <p className="text-[11px] text-muted">
                        Started {new Date(f.startedAt).toLocaleString()}
                      </p>
                    </div>
                    <button
                      onClick={() => deleteFast(f.id)}
                      className="text-muted hover:text-[#A44A4A]"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SLEEP & RECOVERY */}
      {tab === "sleep" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={handleSaveSleep}
            className="rounded-[22px] border border-line bg-white p-6 shadow-soft"
          >
            <h2 className="text-[16px] font-semibold">Log sleep & recovery</h2>
            <p className="mt-1 text-[12px] text-muted">
              Track sleep duration and how rested you feel. MyFit Companion does not diagnose sleep
              conditions.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-muted">Bedtime</label>
                <input
                  type="datetime-local"
                  value={bedtime}
                  onChange={(e) => setBedtime(e.target.value)}
                  className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-[12px]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-muted">Wake time</label>
                <input
                  type="datetime-local"
                  value={wakeTime}
                  onChange={(e) => setWakeTime(e.target.value)}
                  className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-[12px]"
                />
              </div>
            </div>

            <div className="mt-4">
              <label className="mb-1.5 block text-[11px] font-medium text-muted">
                Subjective quality (1 = restless, 5 = deeply rested)
              </label>
              <div className="flex gap-2">
                {([1, 2, 3, 4, 5] as const).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setSleepQuality(q)}
                    className={`flex-1 rounded-xl py-2 text-[13px] font-semibold transition ${
                      sleepQuality === q
                        ? "bg-forest text-white"
                        : "border border-line bg-canvas text-muted"
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            <input
              value={sleepNote}
              onChange={(e) => setSleepNote(e.target.value)}
              placeholder="Optional note (e.g. woke up refreshed)"
              className="mt-4 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-[12px]"
            />

            <button
              type="submit"
              className="mt-4 w-full rounded-xl bg-forest py-2.5 text-[13px] font-semibold text-white"
            >
              Save sleep log
            </button>
          </form>

          <div className="rounded-[22px] border border-line bg-white p-6 shadow-soft">
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-semibold">Sleep history</h2>
              <span className="rounded-full bg-[#EFF4EC] px-3 py-1 text-[11px] font-semibold text-forest">
                Avg: {avgSleepHours} hrs
              </span>
            </div>
            <div className="mt-4 space-y-2.5">
              {state.sleepLogs.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-xl border border-line bg-canvas/50 px-4 py-3"
                >
                  <div>
                    <p className="text-[13px] font-semibold">
                      {(s.durationMinutes / 60).toFixed(1)} hours · Quality {s.quality}/5
                    </p>
                    <p className="text-[11px] text-muted">
                      {s.localDate} {s.note ? `· ${s.note}` : ""}
                    </p>
                  </div>
                  <button
                    onClick={() => deleteSleep(s.id)}
                    className="text-muted hover:text-[#A44A4A]"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
