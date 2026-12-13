"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ChevronRight,
  Droplets,
  Flame,
  Footprints,
  Heart,
  Moon,
  Plus,
  Sparkles,
  Target,
  Timer,
  Trash2,
  Utensils,
  Weight,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useWellness } from "@/lib/store";
import {
  buildWeeklyCheckIn,
  shiftLocalDate,
  sumDailyMeals,
  sumMealNutrients,
} from "@/lib/nutrition-engine";

export default function DashboardPage() {
  const {
    state,
    today,
    activeCalorieTarget,
    activeMacroTargets,
    activeWaterTargetMl,
    addWater,
    addWeight,
    deleteMeal,
  } = useWellness();

  const [showQuickWeight, setShowQuickWeight] = useState(false);
  const [weightInput, setWeightInput] = useState(String(state.profile.currentWeightKg));
  const [weightNote, setWeightNote] = useState("");

  const todayMeals = useMemo(
    () => state.meals.filter((m) => m.localDate === today),
    [state.meals, today]
  );

  const dailyNutrients = useMemo(
    () => sumDailyMeals(state.meals, today),
    [state.meals, today]
  );

  const todayWaterMl = useMemo(
    () =>
      state.waterLogs
        .filter((w) => w.localDate === today)
        .reduce((acc, w) => acc + w.amountMl, 0),
    [state.waterLogs, today]
  );

  const sortedWeights = useMemo(
    () => [...state.weightLogs].sort((a, b) => b.loggedAt.localeCompare(a.loggedAt)),
    [state.weightLogs]
  );
  const latestWeight = sortedWeights[0]?.weightKg ?? state.profile.currentWeightKg;
  const startingWeight =
    sortedWeights[sortedWeights.length - 1]?.weightKg ?? state.profile.startingWeightKg;
  const weightDelta = Math.round((latestWeight - startingWeight) * 10) / 10;

  // Last 7 days workout activity bars
  const weeklyActivity = useMemo(() => {
    return Array.from({ length: 7 }, (_, idx) => {
      const dateStr = shiftLocalDate(today, idx - 6);
      const mins = state.workouts
        .filter((w) => w.localDate === dateStr)
        .reduce((sum, w) => sum + w.durationMinutes, 0);
      const dt = new Date(`${dateStr}T12:00:00Z`);
      const dayLetter = new Intl.DateTimeFormat("en-US", {
        weekday: "short",
        timeZone: "UTC",
      })
        .format(dt)
        .slice(0, 1);
      return { dateStr, dayLetter, mins };
    });
  }, [state.workouts, today]);

  const weeklyWorkoutMinutes = weeklyActivity.reduce((s, d) => s + d.mins, 0);
  const weeklyWorkoutCount = state.workouts.filter(
    (w) => w.localDate >= shiftLocalDate(today, -6)
  ).length;

  const activeFast = state.fastingSessions.find((f) => f.status === "active");
  const latestSleep = state.sleepLogs[0];

  const weeklyCheckIn = useMemo(
    () =>
      buildWeeklyCheckIn({
        today,
        meals: state.meals,
        waterLogs: state.waterLogs,
        weightLogs: state.weightLogs,
        workouts: state.workouts,
        waterTargetMl: activeWaterTargetMl,
      }),
    [today, state.meals, state.waterLogs, state.weightLogs, state.workouts, activeWaterTargetMl]
  );

  const remainingKcal = Math.max(0, activeCalorieTarget - dailyNutrients.calories);
  const caloriePct = Math.min(100, Math.round((dailyNutrients.calories / Math.max(1, activeCalorieTarget)) * 100));
  const waterPct = Math.min(100, Math.round((todayWaterMl / Math.max(1, activeWaterTargetMl)) * 100));

  // Contextual, non-diagnostic insight derived strictly from actual logged records
  const wellnessInsight = useMemo(() => {
    if (todayMeals.length === 0) {
      return "You haven't logged a meal today yet. Starting with a single entry helps build clarity without pressure.";
    }
    if (dailyNutrients.protein < activeMacroTargets.protein * 0.5 && dailyNutrients.calories > activeCalorieTarget * 0.45) {
      return `Protein is at ${dailyNutrients.protein}g of your ${activeMacroTargets.protein}g target so far. Adding lean protein like grilled fish, eggs, beans, or moi moi can support fullness.`;
    }
    if (todayWaterMl < activeWaterTargetMl * 0.5) {
      return `You've logged ${(todayWaterMl / 1000).toFixed(2)} L of water today. A quick glass before your next meal is an easy hydration boost.`;
    }
    if (dailyNutrients.fibre >= activeMacroTargets.fibre * 0.7) {
      return `Great fibre intake today (${dailyNutrients.fibre}g logged), which supports steady energy and satiety.`;
    }
    return `You've logged ${todayMeals.length} meal${todayMeals.length === 1 ? "" : "s"} and ${(todayWaterMl / 1000).toFixed(2)} L of water today. Consistent check-ins build sustainable progress.`;
  }, [
    todayMeals.length,
    dailyNutrients,
    activeMacroTargets.protein,
    activeMacroTargets.fibre,
    activeCalorieTarget,
    todayWaterMl,
    activeWaterTargetMl,
  ]);

  const greeting = useMemo(() => {
    const hr = new Date().getHours();
    if (hr < 12) return "Good morning";
    if (hr < 17) return "Good afternoon";
    return "Good evening";
  }, []);

  const handleQuickWeightSave = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(weightInput);
    if (Number.isNaN(val) || val <= 20 || val >= 400) return;
    addWeight(val, today, weightNote);
    setWeightNote("");
    setShowQuickWeight(false);
  };

  return (
    <AppShell
      title="Your wellness overview"
      subtitle={`${greeting}, ${state.profile.displayName}. Here is how today is shaping up.`}
    >
      {/* Quick Actions Strip (horizontal scroll on mobile) */}
      <div className="no-scrollbar mb-5 flex gap-2 overflow-x-auto pb-1">
        <Link
          href="/nutrition"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-forest px-3.5 py-2 text-[12px] font-semibold text-white transition hover:bg-[#1B3C2E]"
        >
          <Plus size={14} /> Log food
        </Link>
        <button
          onClick={() => addWater(250, today)}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-2 text-[12px] font-medium text-ink transition hover:border-sage"
        >
          <Droplets size={14} className="text-[#5C9197]" /> +250 ml
        </button>
        <button
          onClick={() => setShowQuickWeight((v) => !v)}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-2 text-[12px] font-medium text-ink transition hover:border-sage"
        >
          <Weight size={14} className="text-forest" /> Weight
        </button>
        <Link
          href="/activity"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-2 text-[12px] font-medium text-ink transition hover:border-sage"
        >
          <Activity size={14} className="text-forest" /> Workout
        </Link>
        {state.profile.fastingEnabled && (
          <Link
            href="/fasting"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-2 text-[12px] font-medium text-ink transition hover:border-sage"
          >
            <Timer size={14} className="text-forest" />
            {activeFast ? "Fasting active" : "Fasting"}
          </Link>
        )}
        <Link
          href="/planner"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-2 text-[12px] font-medium text-ink transition hover:border-sage"
        >
          <Utensils size={14} className="text-forest" /> Planner
        </Link>
        <Link
          href="/activity?tab=sleep"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-2 text-[12px] font-medium text-ink transition hover:border-sage"
        >
          <Moon size={14} className="text-forest" /> Sleep
        </Link>
      </div>

      {/* Inline Quick Weight Form */}
      {showQuickWeight && (
        <form
          onSubmit={handleQuickWeightSave}
          className="mb-6 grid gap-3 rounded-2xl border border-line bg-white p-4 shadow-soft sm:grid-cols-[140px_1fr_auto]"
        >
          <input
            type="number"
            step="0.1"
            min="25"
            max="350"
            value={weightInput}
            onChange={(e) => setWeightInput(e.target.value)}
            placeholder="Weight (kg)"
            className="rounded-xl border border-line bg-canvas px-3 py-2 text-[13px] outline-none focus:border-forest"
            required
          />
          <input
            type="text"
            value={weightNote}
            onChange={(e) => setWeightNote(e.target.value)}
            placeholder="Optional note (e.g. morning check-in)"
            className="rounded-xl border border-line bg-canvas px-3 py-2 text-[13px] outline-none focus:border-forest"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              className="rounded-xl bg-forest px-4 py-2 text-[12px] font-semibold text-white"
            >
              Save check-in
            </button>
            <button
              type="button"
              onClick={() => setShowQuickWeight(false)}
              className="rounded-xl border border-line px-3 py-2 text-[12px] text-muted"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Row 1: Daily Nutrition + Hydration */}
      <div className="grid gap-4 xl:grid-cols-[1.55fr_1fr]">
        <div className="rounded-[22px] bg-forest p-5 text-white shadow-soft sm:p-7">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[12px] text-[#C6D5C9]">Daily nutrition estimate</p>
              <p className="mt-1.5 text-[28px] font-semibold tracking-[-0.04em] sm:text-[34px]">
                {dailyNutrients.calories.toLocaleString()}{" "}
                <span className="text-[13px] font-normal text-[#C6D5C9]">
                  / {activeCalorieTarget.toLocaleString()} kcal
                </span>
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/10">
              <Flame size={19} />
            </div>
          </div>

          <div className="mt-5 h-2 overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-[#C4D7B9] transition-all duration-300"
              style={{ width: `${caloriePct}%` }}
            />
          </div>
          <div className="mt-2.5 flex justify-between text-[11px] text-[#C6D5C9]">
            <span>{caloriePct}% of daily estimate</span>
            <span>{remainingKcal.toLocaleString()} kcal estimated allowance left</span>
          </div>

          {/* 4 Macros: Protein, Carbs, Fat, Fibre */}
          <div className="mt-6 grid grid-cols-2 gap-3 border-t border-white/15 pt-5 sm:grid-cols-4">
            {[
              { label: "Protein", val: dailyNutrients.protein, target: activeMacroTargets.protein },
              { label: "Carbs", val: dailyNutrients.carbs, target: activeMacroTargets.carbs },
              { label: "Fat", val: dailyNutrients.fat, target: activeMacroTargets.fat },
              { label: "Fibre", val: dailyNutrients.fibre, target: activeMacroTargets.fibre },
            ].map((m) => (
              <div key={m.label}>
                <p className="text-[18px] font-semibold">
                  {m.val}g{" "}
                  <span className="text-[11px] font-normal text-[#B8CABD]">/ {m.target}g</span>
                </p>
                <p className="mt-0.5 text-[10px] text-[#C6D5C9]">{m.label}</p>
                <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-[#A9BCA8]"
                    style={{ width: `${Math.min(100, (m.val / Math.max(1, m.target)) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Hydration Card */}
        <div className="flex flex-col justify-between rounded-[22px] border border-line bg-white p-5 shadow-soft sm:p-6">
          <div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[12px] text-muted">Hydration</p>
                <h2 className="mt-0.5 text-[18px] font-semibold tracking-tight">Water intake</h2>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#EDF4F5] text-[#5C9197]">
                <Droplets size={19} />
              </div>
            </div>

            <div className="mt-4 flex items-end gap-2">
              <span className="text-[32px] font-semibold tracking-[-0.04em]">
                {(todayWaterMl / 1000).toFixed(2)}
              </span>
              <span className="mb-1 text-[12px] text-muted">
                / {(activeWaterTargetMl / 1000).toFixed(1)} L ({waterPct}%)
              </span>
            </div>

            <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-[#EBF1F0]">
              <div
                className="h-full rounded-full bg-[#77A9AD] transition-all duration-300"
                style={{ width: `${waterPct}%` }}
              />
            </div>
          </div>

          <div className="mt-5">
            <p className="mb-2 text-[11px] text-muted">Quick add</p>
            <div className="flex flex-wrap gap-2">
              {state.preferences.waterContainersMl.map((ml) => (
                <button
                  key={ml}
                  onClick={() => addWater(ml, today)}
                  className="rounded-full bg-[#EDF4F1] px-3 py-1.5 text-[11px] font-semibold text-forest transition hover:bg-[#DCE9E1]"
                >
                  +{ml} ml
                </button>
              ))}
            </div>
            <Link
              href="/progress?tab=hydration"
              className="mt-4 inline-flex items-center gap-1 text-[11px] font-semibold text-forest hover:underline"
            >
              Hydration history <ChevronRight size={13} />
            </Link>
          </div>
        </div>
      </div>

      {/* Row 2: Movement + Weight */}
      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <div className="rounded-[22px] border border-line bg-white p-5 shadow-soft sm:p-6 lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[12px] text-muted">Movement & recovery</p>
              <h2 className="mt-0.5 text-[17px] font-semibold">Activity this week</h2>
            </div>
            <Link
              href="/activity"
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-forest hover:underline"
            >
              Open activity <ChevronRight size={14} />
            </Link>
          </div>

          <div className="mt-6 flex h-[126px] items-end justify-between gap-2.5">
            {weeklyActivity.map((d) => {
              const barPct = Math.min(100, Math.max(8, Math.round((d.mins / 60) * 100)));
              return (
                <div key={d.dateStr} className="flex flex-1 flex-col items-center gap-2">
                  <div className="flex h-[96px] w-full items-end justify-center rounded-t-xl bg-[#F4F6F1]">
                    <div
                      title={`${d.mins} min`}
                      className={`w-full max-w-[28px] rounded-t-lg transition-all ${
                        d.mins > 0 ? "bg-forest/80" : "bg-[#DFE7DC]"
                      }`}
                      style={{ height: `${d.mins > 0 ? barPct : 10}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-medium text-muted">{d.dayLetter}</span>
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3.5 text-[12px] text-muted">
            <span className="inline-flex items-center gap-1.5">
              <Footprints size={14} className="text-forest" />
              {weeklyWorkoutCount} session{weeklyWorkoutCount === 1 ? "" : "s"} ·{" "}
              {weeklyWorkoutMinutes} min this week
            </span>
            {latestSleep && (
              <span className="inline-flex items-center gap-1.5">
                <Moon size={14} className="text-forest" />
                Last sleep: {(latestSleep.durationMinutes / 60).toFixed(1)} hrs
              </span>
            )}
          </div>
        </div>

        {/* Weight Card */}
        <div className="flex flex-col justify-between rounded-[22px] border border-line bg-white p-5 shadow-soft sm:p-6">
          <div>
            <p className="text-[12px] text-muted">Latest check-in</p>
            <h2 className="mt-0.5 text-[17px] font-semibold">Weight progress</h2>

            <div className="mt-5 flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F0F3EC] text-forest">
                <Weight size={19} />
              </div>
              <div>
                <p className="text-[26px] font-semibold tracking-[-0.04em]">
                  {latestWeight.toFixed(1)}{" "}
                  <span className="text-[12px] font-normal text-muted">kg</span>
                </p>
                <p className="text-[11px] text-muted">
                  {weightDelta === 0
                    ? "Baseline recorded"
                    : `${weightDelta > 0 ? "+" : ""}${weightDelta} kg since start (${startingWeight} kg)`}
                </p>
              </div>
            </div>

            <div className="mt-5 rounded-xl bg-[#F4F6F1] p-3">
              <div className="flex items-center gap-2 text-[12px] text-forest">
                <Target size={14} />
                <span className="font-semibold">{state.profile.targetWeightKg} kg goal reference</span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-muted">
                Daily scale shifts naturally reflect water, digestion, and hormones. Focus on the
                overall trend.
              </p>
            </div>
          </div>

          <Link
            href="/progress"
            className="mt-4 inline-flex w-full items-center justify-center gap-1 rounded-xl border border-line py-2.5 text-[12px] font-semibold text-forest transition hover:bg-[#F5F7F2]"
          >
            View weight chart <ChevronRight size={14} />
          </Link>
        </div>
      </div>

      {/* Row 3: Today's Meals + Contextual Wellness Note */}
      <div className="mt-5 grid gap-4 xl:grid-cols-[1.35fr_1fr]">
        <div className="rounded-[22px] border border-line bg-white p-5 shadow-soft sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[12px] text-muted">Food diary</p>
              <h2 className="mt-0.5 text-[17px] font-semibold">Today’s meals</h2>
            </div>
            <Link
              href="/nutrition"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#EDF3EB] px-3.5 py-2 text-[12px] font-semibold text-forest transition hover:bg-[#DFEBE0]"
            >
              <Plus size={14} /> Log meal
            </Link>
          </div>

          {todayMeals.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-line bg-canvas/60 p-6 text-center">
              <Utensils size={20} className="mx-auto text-muted" />
              <p className="mt-2 text-[13px] font-medium text-ink">No meals logged today yet</p>
              <p className="mt-1 text-[12px] text-muted">
                Search Nigerian & international foods with familiar serving units like wraps, ladles,
                and bowls.
              </p>
            </div>
          ) : (
            <div className="mt-4 divide-y divide-line">
              {todayMeals.map((meal) => {
                const totals = sumMealNutrients(meal);
                return (
                  <div key={meal.id} className="flex items-center gap-3 py-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F3F5EF] text-[12px] font-semibold uppercase text-forest">
                      {meal.mealType.slice(0, 2)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold text-ink">{meal.name}</p>
                      <p className="mt-0.5 truncate text-[11px] text-muted">
                        {meal.items.map((i) => `${i.foodName} (${i.quantity} × ${i.servingUnit})`).join(" · ")}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[13px] font-semibold text-ink">{totals.calories} kcal</p>
                      <p className="mt-0.5 text-[10px] text-muted">
                        P {totals.protein}g · C {totals.carbs}g · F {totals.fat}g
                      </p>
                    </div>
                    <button
                      onClick={() => deleteMeal(meal.id)}
                      aria-label={`Delete ${meal.name}`}
                      className="ml-1 rounded-lg p-1.5 text-muted transition hover:bg-[#F7EFEF] hover:text-[#A44A4A]"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          <Link
            href="/nutrition"
            className="mt-4 inline-flex items-center gap-1 text-[12px] font-semibold text-forest hover:underline"
          >
            Open full food diary & Nigerian food search <ChevronRight size={14} />
          </Link>
        </div>

        <div className="flex flex-col justify-between rounded-[22px] border border-line bg-white p-5 shadow-soft sm:p-6">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F0F3EC] text-forest">
                <Heart size={17} />
              </div>
              <div>
                <p className="text-[12px] text-muted">Based on your records</p>
                <h2 className="text-[15px] font-semibold">Wellness note</h2>
              </div>
            </div>
            <p className="mt-5 text-[14px] leading-6 text-[#4D5B52]">{wellnessInsight}</p>
          </div>
          <div className="mt-6 flex items-center gap-2 rounded-xl bg-[#F4F7F2] px-3.5 py-2.5 text-[11px] font-medium text-forest">
            <Sparkles size={14} />
            <span>Unused calorie allowance is never a requirement to eat less.</span>
          </div>
        </div>
      </div>

      {/* Weekly Check-in Summary */}
      <div className="mt-5 rounded-[22px] border border-line bg-white p-5 shadow-soft sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[12px] text-muted">7-day calm check-in</p>
            <h2 className="mt-0.5 text-[16px] font-semibold">Your weekly rhythm</h2>
          </div>
          <Link
            href="/progress"
            className="inline-flex items-center gap-1 text-[12px] font-semibold text-forest hover:underline"
          >
            Full analytics <ChevronRight size={14} />
          </Link>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl bg-[#F5F7F2] p-3.5">
            <p className="text-[11px] text-muted">7-day avg energy</p>
            <p className="mt-1 text-[18px] font-semibold text-forest">
              {weeklyCheckIn.avgCalories > 0 ? `${weeklyCheckIn.avgCalories} kcal` : "—"}
            </p>
            <p className="text-[10px] text-muted">Avg protein: {weeklyCheckIn.avgProteinG}g</p>
          </div>
          <div className="rounded-xl bg-[#F5F7F2] p-3.5">
            <p className="text-[11px] text-muted">7-day avg weight</p>
            <p className="mt-1 text-[18px] font-semibold text-ink">
              {weeklyCheckIn.currentWeekAvgWeightKg !== null
                ? `${weeklyCheckIn.currentWeekAvgWeightKg} kg`
                : "—"}
            </p>
            <p className="text-[10px] text-muted">
              {weeklyCheckIn.weightTrendDeltaKg !== null
                ? `${weeklyCheckIn.weightTrendDeltaKg > 0 ? "+" : ""}${weeklyCheckIn.weightTrendDeltaKg} kg vs prior wk`
                : "Steady tracking"}
            </p>
          </div>
          <div className="rounded-xl bg-[#F5F7F2] p-3.5">
            <p className="text-[11px] text-muted">Hydrated days</p>
            <p className="mt-1 text-[18px] font-semibold text-ink">
              {weeklyCheckIn.daysHydrated} / 7
            </p>
            <p className="text-[10px] text-muted">Reached 80%+ of water goal</p>
          </div>
          <div className="rounded-xl bg-[#F5F7F2] p-3.5">
            <p className="text-[11px] text-muted">Movement sessions</p>
            <p className="mt-1 text-[18px] font-semibold text-ink">
              {weeklyCheckIn.workoutSessions}
            </p>
            <p className="text-[10px] text-muted">
              {weeklyCheckIn.daysMealsLogged}/7 days with meals logged
            </p>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
