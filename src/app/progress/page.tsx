"use client";

import React, { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import {
  BarChart3,
  Check,
  Download,
  Droplets,
  Info,
  Pencil,
  Ruler,
  Trash2,
  Weight,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useWellness } from "@/lib/store";
import { buildWeightTrendSeries, shiftLocalDate, sumDailyMeals } from "@/lib/nutrition-engine";

const ChartFallback = () => (
  <div className="flex h-full items-center justify-center text-[12px] text-muted">
    Loading chart...
  </div>
);

const WeightTrendChart = dynamic(
  () => import("@/components/ProgressCharts").then((m) => m.WeightTrendChart),
  { ssr: false, loading: ChartFallback }
);
const MeasurementsTrendChart = dynamic(
  () => import("@/components/ProgressCharts").then((m) => m.MeasurementsTrendChart),
  { ssr: false, loading: ChartFallback }
);
const HydrationBarChart = dynamic(
  () => import("@/components/ProgressCharts").then((m) => m.HydrationBarChart),
  { ssr: false, loading: ChartFallback }
);
const NutritionTrendChart = dynamic(
  () => import("@/components/ProgressCharts").then((m) => m.NutritionTrendChart),
  { ssr: false, loading: ChartFallback }
);

const WEIGHT_RANGES = [
  { id: "7d", label: "7D", days: 7 },
  { id: "30d", label: "30D", days: 30 },
  { id: "90d", label: "90D", days: 90 },
  { id: "180d", label: "6M", days: 180 },
  { id: "365d", label: "1Y", days: 365 },
  { id: "all", label: "All", days: 9999 },
];

const ANALYTICS_PERIODS = [
  { id: "weekly", label: "Weekly (7D)", days: 7 },
  { id: "monthly", label: "Monthly (30D)", days: 30 },
  { id: "quarterly", label: "Quarterly (90D)", days: 90 },
  { id: "yearly", label: "Yearly (365D)", days: 365 },
];

export default function ProgressPage() {
  const {
    state,
    today,
    activeCalorieTarget,
    activeWaterTargetMl,
    addWeight,
    updateWeight,
    deleteWeight,
    addMeasurement,
    deleteMeasurement,
    addWater,
    deleteWater,
    exportMealsCsv,
    exportDataJson,
  } = useWellness();

  const [tab, setTab] = useState<"weight" | "measurements" | "hydration" | "analytics">("weight");
  const [rangeId, setRangeId] = useState("90d");
  const [analyticsPeriodId, setAnalyticsPeriodId] = useState("weekly");

  // Respect ?tab=hydration|measurements|analytics from links
  useEffect(() => {
    if (typeof window === "undefined") return;
    const param = new URLSearchParams(window.location.search).get("tab");
    if (param === "weight" || param === "measurements" || param === "hydration" || param === "analytics") {
      setTab(param);
    }
  }, []);

  // Weight form & inline edit state
  const [wtValue, setWtValue] = useState(String(state.profile.currentWeightKg));
  const [wtDate, setWtDate] = useState(today);
  const [wtNote, setWtNote] = useState("");
  const [editingWeightId, setEditingWeightId] = useState<string | null>(null);
  const [editWtVal, setEditWtVal] = useState("");
  const [editWtNote, setEditWtNote] = useState("");

  // Measurement form state (includes custom measurement per PRD 3.7)
  const [waist, setWaist] = useState("");
  const [hips, setHips] = useState("");
  const [chest, setChest] = useState("");
  const [thigh, setThigh] = useState("");
  const [arm, setArm] = useState("");
  const [neck, setNeck] = useState("");
  const [bodyFat, setBodyFat] = useState("");
  const [customLabel, setCustomLabel] = useState("");
  const [customValue, setCustomValue] = useState("");
  const [mNote, setMNote] = useState("");

  // Hydration custom input
  const [customWaterMl, setCustomWaterMl] = useState("300");

  // === WEIGHT CALCULATIONS ===
  const sortedWeightsDesc = useMemo(
    () => [...state.weightLogs].sort((a, b) => b.localDate.localeCompare(a.localDate)),
    [state.weightLogs]
  );

  const filteredWeightSeries = useMemo(() => {
    const range = WEIGHT_RANGES.find((r) => r.id === rangeId) ?? WEIGHT_RANGES[2];
    const cutoff = range.days >= 9999 ? "0000-01-01" : shiftLocalDate(today, -range.days);
    const logs = state.weightLogs.filter((w) => w.localDate >= cutoff);
    return buildWeightTrendSeries(logs, 7);
  }, [state.weightLogs, rangeId, today]);

  const latestWeight = sortedWeightsDesc[0]?.weightKg ?? state.profile.currentWeightKg;
  const startingWeight =
    sortedWeightsDesc[sortedWeightsDesc.length - 1]?.weightKg ?? state.profile.startingWeightKg;
  const periodChangeKg = useMemo(() => {
    if (filteredWeightSeries.length < 2) return 0;
    const first = filteredWeightSeries[0].weightKg;
    const last = filteredWeightSeries[filteredWeightSeries.length - 1].weightKg;
    return Math.round((last - first) * 10) / 10;
  }, [filteredWeightSeries]);
  const toGoalKg = Math.round((latestWeight - state.profile.targetWeightKg) * 10) / 10;

  // === BODY MEASUREMENTS CALCULATIONS ===
  const sortedMeasurementsAsc = useMemo(
    () => [...state.measurements].sort((a, b) => a.localDate.localeCompare(b.localDate)),
    [state.measurements]
  );

  const measurementChartData = useMemo(
    () =>
      sortedMeasurementsAsc.map((m) => ({
        label: m.localDate.slice(5),
        waist: m.waistCm,
        hips: m.hipsCm,
        chest: m.chestCm,
      })),
    [sortedMeasurementsAsc]
  );

  const measurementComparison = useMemo(() => {
    if (sortedMeasurementsAsc.length === 0) return null;
    const baseline = sortedMeasurementsAsc[0];
    const latest = sortedMeasurementsAsc[sortedMeasurementsAsc.length - 1];
    const diff = (a?: number, b?: number) =>
      a !== undefined && b !== undefined ? Math.round((a - b) * 10) / 10 : null;
    return {
      baselineDate: baseline.localDate,
      latestDate: latest.localDate,
      waist: { latest: latest.waistCm, delta: diff(latest.waistCm, baseline.waistCm) },
      hips: { latest: latest.hipsCm, delta: diff(latest.hipsCm, baseline.hipsCm) },
      chest: { latest: latest.chestCm, delta: diff(latest.chestCm, baseline.chestCm) },
      bodyFat: { latest: latest.bodyFatPct, delta: diff(latest.bodyFatPct, baseline.bodyFatPct) },
    };
  }, [sortedMeasurementsAsc]);

  // === HYDRATION CALCULATIONS ===
  const hydrationWeek = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const dateStr = shiftLocalDate(today, i - 6);
      const totalMl = state.waterLogs
        .filter((w) => w.localDate === dateStr)
        .reduce((s, w) => s + w.amountMl, 0);
      return { date: dateStr.slice(5), fullDate: dateStr, ml: totalMl };
    });
  }, [state.waterLogs, today]);

  const todayWaterMl = hydrationWeek[hydrationWeek.length - 1]?.ml ?? 0;
  const avgWaterWeekMl = Math.round(
    hydrationWeek.reduce((s, d) => s + d.ml, 0) / Math.max(1, hydrationWeek.length)
  );
  const daysMeetingWaterGoal = hydrationWeek.filter((d) => d.ml >= activeWaterTargetMl).length;

  // === ANALYTICS CALCULATIONS ===
  const activePeriod =
    ANALYTICS_PERIODS.find((p) => p.id === analyticsPeriodId) ?? ANALYTICS_PERIODS[0];

  const analyticsStats = useMemo(() => {
    const days = activePeriod.days;
    const cutoff = shiftLocalDate(today, -(days - 1));
    const dateList = Array.from({ length: Math.min(days, 14) }, (_, i) =>
      shiftLocalDate(today, i - (Math.min(days, 14) - 1))
    );

    const chartPoints = dateList.map((d) => {
      const t = sumDailyMeals(state.meals, d);
      return { label: d.slice(5), calories: t.calories, protein: t.protein };
    });

    const periodMealDates = Array.from(
      new Set(state.meals.filter((m) => m.localDate >= cutoff).map((m) => m.localDate))
    );
    const mealTotals = periodMealDates.map((d) => sumDailyMeals(state.meals, d));
    const avgCalories =
      mealTotals.length > 0
        ? Math.round(mealTotals.reduce((s, t) => s + t.calories, 0) / mealTotals.length)
        : 0;
    const avgProtein =
      mealTotals.length > 0
        ? Math.round((mealTotals.reduce((s, t) => s + t.protein, 0) / mealTotals.length) * 10) / 10
        : 0;

    const periodWorkouts = state.workouts.filter((w) => w.localDate >= cutoff);
    const workoutMinutes = periodWorkouts.reduce((s, w) => s + w.durationMinutes, 0);

    const periodSleep = state.sleepLogs.filter((s) => s.localDate >= cutoff);
    const avgSleepHours =
      periodSleep.length > 0
        ? Math.round(
            (periodSleep.reduce((s, l) => s + l.durationMinutes, 0) / periodSleep.length / 60) * 10
          ) / 10
        : 0;

    return {
      chartPoints,
      loggedMealDays: periodMealDates.length,
      missingMealDays: Math.max(0, days - periodMealDates.length),
      avgCalories,
      avgProtein,
      workoutCount: periodWorkouts.length,
      workoutMinutes,
      avgSleepHours,
    };
  }, [activePeriod.days, state.meals, state.workouts, state.sleepLogs, today]);

  // 14-day habit consistency grid
  const habitGrid = useMemo(() => {
    return Array.from({ length: 14 }, (_, i) => {
      const dateStr = shiftLocalDate(today, i - 13);
      const hasMeal = state.meals.some((m) => m.localDate === dateStr);
      const hasWater = state.waterLogs.some((w) => w.localDate === dateStr);
      const hasMove = state.workouts.some((w) => w.localDate === dateStr);
      const count = (hasMeal ? 1 : 0) + (hasWater ? 1 : 0) + (hasMove ? 1 : 0);
      return { dateStr, label: dateStr.slice(8), hasMeal, hasWater, hasMove, count };
    });
  }, [state.meals, state.waterLogs, state.workouts, today]);

  // === HANDLERS ===
  const handleAddWeight = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(wtValue);
    if (Number.isNaN(val) || val < 25 || val > 350) return;
    addWeight(val, wtDate, wtNote);
    setWtNote("");
  };

  const handleSaveWeightEdit = (id: string) => {
    const val = parseFloat(editWtVal);
    if (Number.isNaN(val) || val < 25 || val > 350) return;
    updateWeight(id, { weightKg: val, note: editWtNote.trim() || undefined });
    setEditingWeightId(null);
  };

  const handleAddMeasurement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!waist && !hips && !chest && !thigh && !arm && !neck && !bodyFat && !customValue) return;
    addMeasurement({
      loggedAt: new Date().toISOString(),
      localDate: today,
      waistCm: waist ? parseFloat(waist) : undefined,
      hipsCm: hips ? parseFloat(hips) : undefined,
      chestCm: chest ? parseFloat(chest) : undefined,
      thighCm: thigh ? parseFloat(thigh) : undefined,
      upperArmCm: arm ? parseFloat(arm) : undefined,
      neckCm: neck ? parseFloat(neck) : undefined,
      bodyFatPct: bodyFat ? parseFloat(bodyFat) : undefined,
      customLabel: customLabel.trim() || undefined,
      customValue: customValue ? parseFloat(customValue) : undefined,
      note: mNote.trim() || undefined,
    });
    setWaist("");
    setHips("");
    setChest("");
    setThigh("");
    setArm("");
    setNeck("");
    setBodyFat("");
    setCustomLabel("");
    setCustomValue("");
    setMNote("");
  };

  const downloadFile = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppShell
      title="Progress & analytics"
      subtitle="Calm trend insights based on your actual records. Short-term fluctuations naturally reflect hydration, digestion, and hormones."
    >
      {/* Tabs */}
      <div className="no-scrollbar mb-5 flex gap-2 overflow-x-auto pb-1">
        {[
          { id: "weight" as const, label: "Weight", icon: Weight },
          { id: "measurements" as const, label: "Measurements", icon: Ruler },
          { id: "hydration" as const, label: "Hydration", icon: Droplets },
          { id: "analytics" as const, label: "Analytics", icon: BarChart3 },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-[12px] font-semibold transition ${
              tab === id
                ? "bg-forest text-white"
                : "border border-line bg-white text-muted hover:border-sage hover:text-ink"
            }`}
          >
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      {/* TAB 1: WEIGHT */}
      {tab === "weight" && (
        <div className="space-y-6">
          {/* Weight Summary Cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-line bg-white p-4 shadow-soft">
              <p className="text-[11px] text-muted">Latest weight</p>
              <p className="mt-1 text-[24px] font-semibold text-ink">
                {latestWeight.toFixed(1)} <span className="text-[12px] font-normal text-muted">kg</span>
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-white p-4 shadow-soft">
              <p className="text-[11px] text-muted">Starting weight</p>
              <p className="mt-1 text-[24px] font-semibold text-ink">
                {startingWeight.toFixed(1)} <span className="text-[12px] font-normal text-muted">kg</span>
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-white p-4 shadow-soft">
              <p className="text-[11px] text-muted">Change ({rangeId.toUpperCase()})</p>
              <p className="mt-1 text-[24px] font-semibold text-forest">
                {periodChangeKg > 0 ? "+" : ""}
                {periodChangeKg} <span className="text-[12px] font-normal text-muted">kg</span>
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-[#EFF4EC] p-4 shadow-soft">
              <p className="text-[11px] text-forest">Target reference</p>
              <p className="mt-1 text-[24px] font-semibold text-forest">
                {state.profile.targetWeightKg} <span className="text-[12px] font-normal">kg</span>
              </p>
              <p className="text-[10px] text-[#5B6B5F]">
                {toGoalKg > 0 ? `${toGoalKg} kg from target` : "At or beyond target"}
              </p>
            </div>
          </div>

          {/* Weight Chart */}
          <div className="rounded-[22px] border border-line bg-white p-5 shadow-soft sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[16px] font-semibold">Weight trend & moving average</h2>
                <p className="text-[11px] text-muted">
                  Solid line = recorded check-in · Dashed line = smoothed 7-entry moving average
                </p>
              </div>
              <div className="flex flex-wrap gap-1">
                {WEIGHT_RANGES.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => setRangeId(r.id)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                      rangeId === r.id ? "bg-forest text-white" : "bg-canvas text-muted"
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 h-[260px] w-full">
              {filteredWeightSeries.length === 0 ? (
                <div className="flex h-full items-center justify-center text-[13px] text-muted">
                  No weight check-ins in this period yet.
                </div>
              ) : (
                <WeightTrendChart
                  data={filteredWeightSeries}
                  targetWeightKg={state.profile.targetWeightKg}
                />
              )}
            </div>

            <p className="mt-4 flex items-center gap-2 rounded-xl bg-[#F5F7F2] px-3.5 py-2.5 text-[11px] text-[#546359]">
              <Info size={14} className="shrink-0 text-forest" />
              Short-term scale shifts often reflect water retention, sodium, digestion, or cycle
              changes—not sudden fat gain or loss.
            </p>
          </div>

          {/* Add + Editable History */}
          <div className="grid gap-6 lg:grid-cols-2">
            <form
              onSubmit={handleAddWeight}
              className="rounded-[22px] border border-line bg-white p-5 shadow-soft sm:p-6"
            >
              <h3 className="text-[15px] font-semibold">Log a weight check-in</h3>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-muted">
                    Weight (kg)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="25"
                    max="350"
                    required
                    value={wtValue}
                    onChange={(e) => setWtValue(e.target.value)}
                    className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-[13px]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-muted">Date</label>
                  <input
                    type="date"
                    value={wtDate}
                    onChange={(e) => setWtDate(e.target.value)}
                    className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-[13px]"
                  />
                </div>
              </div>
              <input
                value={wtNote}
                onChange={(e) => setWtNote(e.target.value)}
                placeholder="Optional note (e.g. morning check-in)"
                className="mt-3 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-[12px]"
              />
              <button
                type="submit"
                className="mt-4 w-full rounded-xl bg-forest py-2.5 text-[13px] font-semibold text-white transition hover:bg-[#1B3C2E]"
              >
                Save weight entry
              </button>
            </form>

            <div className="rounded-[22px] border border-line bg-white p-5 shadow-soft sm:p-6">
              <h3 className="text-[15px] font-semibold">
                Check-in history ({sortedWeightsDesc.length})
              </h3>
              <div className="mt-3 max-h-[270px] divide-y divide-line overflow-y-auto pr-1">
                {sortedWeightsDesc.map((w) => {
                  const isEditing = editingWeightId === w.id;
                  return (
                    <div key={w.id} className="py-2.5">
                      {isEditing ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="number"
                            step="0.1"
                            value={editWtVal}
                            onChange={(e) => setEditWtVal(e.target.value)}
                            className="w-24 rounded-lg border border-forest bg-canvas px-2.5 py-1.5 text-[12px]"
                          />
                          <input
                            value={editWtNote}
                            onChange={(e) => setEditWtNote(e.target.value)}
                            placeholder="Note"
                            className="min-w-0 flex-1 rounded-lg border border-line bg-canvas px-2.5 py-1.5 text-[12px]"
                          />
                          <button
                            onClick={() => handleSaveWeightEdit(w.id)}
                            className="rounded-lg bg-forest p-1.5 text-white"
                            aria-label="Save edit"
                          >
                            <Check size={14} />
                          </button>
                          <button
                            onClick={() => setEditingWeightId(null)}
                            className="rounded-lg border border-line p-1.5 text-muted"
                            aria-label="Cancel edit"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="text-[13px] font-semibold">{w.weightKg.toFixed(1)} kg</p>
                            <p className="text-[11px] text-muted">
                              {w.localDate} {w.note ? `· ${w.note}` : ""}
                            </p>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => {
                                setEditingWeightId(w.id);
                                setEditWtVal(String(w.weightKg));
                                setEditWtNote(w.note ?? "");
                              }}
                              aria-label="Edit weight entry"
                              className="rounded-lg p-1.5 text-muted hover:bg-canvas hover:text-forest"
                            >
                              <Pencil size={13} />
                            </button>
                            <button
                              onClick={() => deleteWeight(w.id)}
                              aria-label="Delete weight entry"
                              className="rounded-lg p-1.5 text-muted hover:bg-[#FDF0F0] hover:text-[#A44A4A]"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: BODY MEASUREMENTS */}
      {tab === "measurements" && (
        <div className="space-y-6">
          {/* Date-based Comparison Cards */}
          {measurementComparison && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "Waist", unit: "cm", data: measurementComparison.waist },
                { label: "Hips", unit: "cm", data: measurementComparison.hips },
                { label: "Chest / bust", unit: "cm", data: measurementComparison.chest },
                { label: "Body fat", unit: "%", data: measurementComparison.bodyFat },
              ].map((item) => (
                <div key={item.label} className="rounded-2xl border border-line bg-white p-4 shadow-soft">
                  <p className="text-[11px] text-muted">{item.label}</p>
                  <p className="mt-1 text-[22px] font-semibold text-ink">
                    {item.data.latest !== undefined ? `${item.data.latest} ${item.unit}` : "—"}
                  </p>
                  <p className="text-[10px] text-forest">
                    {item.data.delta !== null
                      ? `${item.data.delta > 0 ? "+" : ""}${item.data.delta} ${item.unit} vs ${measurementComparison.baselineDate}`
                      : "Private baseline"}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Trend Chart */}
          {measurementChartData.length >= 2 && (
            <div className="rounded-[22px] border border-line bg-white p-5 shadow-soft sm:p-6">
              <h2 className="text-[16px] font-semibold">Measurement trends</h2>
              <p className="text-[11px] text-muted">
                Private by default — never shared publicly.
              </p>
              <div className="mt-4 h-[230px] w-full">
                <MeasurementsTrendChart data={measurementChartData} />
              </div>
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-2">
            <form
              onSubmit={handleAddMeasurement}
              className="rounded-[22px] border border-line bg-white p-5 shadow-soft sm:p-6"
            >
              <h2 className="text-[16px] font-semibold">Record body measurements</h2>
              <p className="mt-1 text-[12px] text-muted">
                Enter whichever measurements are useful to you. All records remain strictly private.
              </p>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {[
                  { label: "Waist (cm)", val: waist, set: setWaist },
                  { label: "Hips (cm)", val: hips, set: setHips },
                  { label: "Chest / Bust", val: chest, set: setChest },
                  { label: "Thigh (cm)", val: thigh, set: setThigh },
                  { label: "Upper arm", val: arm, set: setArm },
                  { label: "Neck (cm)", val: neck, set: setNeck },
                  { label: "Body fat %", val: bodyFat, set: setBodyFat },
                ].map((field) => (
                  <div key={field.label}>
                    <label className="mb-1 block text-[11px] font-medium text-muted">
                      {field.label}
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={field.val}
                      onChange={(e) => field.set(e.target.value)}
                      className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-[12px]"
                    />
                  </div>
                ))}
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <input
                  value={customLabel}
                  onChange={(e) => setCustomLabel(e.target.value)}
                  placeholder="Custom measurement name (opt.)"
                  className="rounded-xl border border-line bg-canvas px-3 py-2 text-[12px]"
                />
                <input
                  type="number"
                  step="0.1"
                  value={customValue}
                  onChange={(e) => setCustomValue(e.target.value)}
                  placeholder="Custom value (cm)"
                  className="rounded-xl border border-line bg-canvas px-3 py-2 text-[12px]"
                />
              </div>

              <input
                value={mNote}
                onChange={(e) => setMNote(e.target.value)}
                placeholder="Optional note"
                className="mt-3 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-[12px]"
              />
              <button
                type="submit"
                className="mt-4 w-full rounded-xl bg-forest py-2.5 text-[13px] font-semibold text-white transition hover:bg-[#1B3C2E]"
              >
                Save measurements
              </button>
            </form>

            <div className="rounded-[22px] border border-line bg-white p-5 shadow-soft sm:p-6">
              <h2 className="text-[16px] font-semibold">
                Measurement history ({state.measurements.length})
              </h2>
              <div className="mt-4 max-h-[340px] space-y-3 overflow-y-auto pr-1">
                {state.measurements.length === 0 ? (
                  <p className="py-6 text-center text-[13px] text-muted">
                    No measurements logged yet.
                  </p>
                ) : (
                  state.measurements.map((m) => (
                    <div key={m.id} className="rounded-xl border border-line bg-canvas/50 p-3.5">
                      <div className="flex items-center justify-between">
                        <p className="text-[12px] font-semibold text-forest">{m.localDate}</p>
                        <button
                          onClick={() => deleteMeasurement(m.id)}
                          className="text-muted hover:text-[#A44A4A]"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-ink">
                        {m.waistCm && <span className="rounded-lg bg-white px-2 py-1">Waist: {m.waistCm} cm</span>}
                        {m.hipsCm && <span className="rounded-lg bg-white px-2 py-1">Hips: {m.hipsCm} cm</span>}
                        {m.chestCm && <span className="rounded-lg bg-white px-2 py-1">Chest: {m.chestCm} cm</span>}
                        {m.thighCm && <span className="rounded-lg bg-white px-2 py-1">Thigh: {m.thighCm} cm</span>}
                        {m.upperArmCm && <span className="rounded-lg bg-white px-2 py-1">Arm: {m.upperArmCm} cm</span>}
                        {m.neckCm && <span className="rounded-lg bg-white px-2 py-1">Neck: {m.neckCm} cm</span>}
                        {m.bodyFatPct && <span className="rounded-lg bg-white px-2 py-1">Body fat: {m.bodyFatPct}%</span>}
                        {m.customLabel && m.customValue !== undefined && (
                          <span className="rounded-lg bg-white px-2 py-1">
                            {m.customLabel}: {m.customValue} cm
                          </span>
                        )}
                      </div>
                      {m.note && <p className="mt-1.5 text-[11px] text-muted">{m.note}</p>}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: HYDRATION */}
      {tab === "hydration" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-line bg-white p-4 shadow-soft">
              <p className="text-[11px] text-muted">Today</p>
              <p className="mt-1 text-[22px] font-semibold text-forest">
                {(todayWaterMl / 1000).toFixed(2)} L
              </p>
              <p className="text-[10px] text-muted">Target {(activeWaterTargetMl / 1000).toFixed(1)} L</p>
            </div>
            <div className="rounded-2xl border border-line bg-white p-4 shadow-soft">
              <p className="text-[11px] text-muted">7-day average</p>
              <p className="mt-1 text-[22px] font-semibold text-ink">
                {(avgWaterWeekMl / 1000).toFixed(2)} L
              </p>
              <p className="text-[10px] text-muted">{avgWaterWeekMl} ml / day</p>
            </div>
            <div className="rounded-2xl border border-line bg-white p-4 shadow-soft">
              <p className="text-[11px] text-muted">Days meeting target</p>
              <p className="mt-1 text-[22px] font-semibold text-ink">{daysMeetingWaterGoal} / 7</p>
              <p className="text-[10px] text-muted">Past 7 days</p>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-[22px] border border-line bg-white p-5 shadow-soft sm:p-6">
              <h2 className="text-[16px] font-semibold">7-day hydration overview</h2>
              <p className="mt-0.5 text-[11px] text-muted">
                Dashed line = daily target ({activeWaterTargetMl} ml). Adjustable anytime.
              </p>
              <div className="mt-4 h-[220px] w-full">
                <HydrationBarChart data={hydrationWeek} targetMl={activeWaterTargetMl} />
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {state.preferences.waterContainersMl.map((ml) => (
                  <button
                    key={ml}
                    onClick={() => addWater(ml, today)}
                    className="rounded-full bg-[#EDF4F1] px-3 py-1.5 text-[11px] font-semibold text-forest hover:bg-[#DCE9E1]"
                  >
                    +{ml} ml
                  </button>
                ))}
              </div>

              <div className="mt-3 flex gap-2">
                <input
                  type="number"
                  min="50"
                  max="3000"
                  value={customWaterMl}
                  onChange={(e) => setCustomWaterMl(e.target.value)}
                  className="w-28 rounded-xl border border-line bg-canvas px-3 py-2 text-[12px]"
                />
                <button
                  onClick={() => addWater(Math.max(50, parseInt(customWaterMl, 10) || 250), today)}
                  className="rounded-xl bg-forest px-4 py-2 text-[12px] font-semibold text-white"
                >
                  Add custom ml
                </button>
              </div>
            </div>

            <div className="rounded-[22px] border border-line bg-white p-5 shadow-soft sm:p-6">
              <h2 className="text-[16px] font-semibold">
                Water log history ({state.waterLogs.length})
              </h2>
              <div className="mt-3 max-h-[320px] divide-y divide-line overflow-y-auto pr-1">
                {state.waterLogs.map((w) => (
                  <div key={w.id} className="flex items-center justify-between py-2.5">
                    <div>
                      <p className="text-[13px] font-semibold">{w.amountMl} ml</p>
                      <p className="text-[11px] text-muted">{w.localDate}</p>
                    </div>
                    <button
                      onClick={() => deleteWater(w.id)}
                      className="rounded-lg p-1.5 text-muted hover:text-[#A44A4A]"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: ANALYTICS & HABITS */}
      {tab === "analytics" && (
        <div className="space-y-6">
          {/* Period Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {ANALYTICS_PERIODS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setAnalyticsPeriodId(p.id)}
                  className={`rounded-xl px-3.5 py-1.5 text-[12px] font-semibold transition ${
                    analyticsPeriodId === p.id
                      ? "bg-forest text-white"
                      : "border border-line bg-white text-muted hover:border-sage"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() =>
                  downloadFile(exportMealsCsv(), `myfit-meals-${today}.csv`, "text/csv;charset=utf-8;")
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-3 py-1.5 text-[12px] font-semibold text-forest hover:border-sage"
              >
                <Download size={14} /> CSV
              </button>
              <button
                onClick={() =>
                  downloadFile(exportDataJson(), `myfit-report-${today}.json`, "application/json")
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-3 py-1.5 text-[12px] font-semibold text-forest hover:border-sage"
              >
                <Download size={14} /> JSON
              </button>
            </div>
          </div>

          {/* Summary Cards */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-2xl border border-line bg-white p-5 shadow-soft">
              <p className="text-[11px] text-muted">Avg daily energy</p>
              <p className="mt-1 text-[24px] font-semibold text-forest">
                {analyticsStats.avgCalories > 0 ? `${analyticsStats.avgCalories} kcal` : "—"}
              </p>
              <p className="text-[10px] text-muted">
                Avg protein: {analyticsStats.avgProtein}g · {analyticsStats.loggedMealDays} logged days
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-white p-5 shadow-soft">
              <p className="text-[11px] text-muted">Activity</p>
              <p className="mt-1 text-[24px] font-semibold text-ink">
                {analyticsStats.workoutCount} sessions
              </p>
              <p className="text-[10px] text-muted">{analyticsStats.workoutMinutes} total minutes</p>
            </div>
            <div className="rounded-2xl border border-line bg-white p-5 shadow-soft">
              <p className="text-[11px] text-muted">Average sleep</p>
              <p className="mt-1 text-[24px] font-semibold text-ink">
                {analyticsStats.avgSleepHours > 0 ? `${analyticsStats.avgSleepHours} hrs` : "—"}
              </p>
              <p className="text-[10px] text-muted">From recorded sleep logs</p>
            </div>
            <div className="rounded-2xl border border-line bg-white p-5 shadow-soft">
              <p className="text-[11px] text-muted">Data completeness</p>
              <p className="mt-1 text-[24px] font-semibold text-ink">
                {analyticsStats.loggedMealDays}/{activePeriod.days}d
              </p>
              <p className="text-[10px] text-muted">
                {analyticsStats.missingMealDays} unlogged days excluded from avg
              </p>
            </div>
          </div>

          {/* Nutrition Trend Chart */}
          <div className="rounded-[22px] border border-line bg-white p-5 shadow-soft sm:p-6">
            <h2 className="text-[16px] font-semibold">Daily calorie trend vs target</h2>
            <p className="mt-0.5 text-[11px] text-muted">
              Based on logged meal estimates. Unlogged days appear as 0 and are excluded from your
              logged-day average.
            </p>
            <div className="mt-4 h-[230px] w-full">
              <NutritionTrendChart
                data={analyticsStats.chartPoints}
                calorieTarget={activeCalorieTarget}
              />
            </div>
          </div>

          {/* 14-day Habit Consistency Grid */}
          <div className="rounded-[22px] border border-line bg-white p-5 shadow-soft sm:p-6">
            <h2 className="text-[16px] font-semibold">14-day habit consistency</h2>
            <p className="mt-0.5 text-[11px] text-muted">
              Shows days with logged meals, water, or movement. Missed days are never punished.
            </p>
            <div className="mt-5 grid grid-cols-7 gap-2">
              {habitGrid.map((d) => {
                const bg =
                  d.count === 3
                    ? "bg-forest text-white"
                    : d.count === 2
                    ? "bg-[#7FA18B] text-white"
                    : d.count === 1
                    ? "bg-[#D3E2D4] text-forest"
                    : "bg-[#F1F3ED] text-muted";
                return (
                  <div
                    key={d.dateStr}
                    title={`${d.dateStr}: ${d.count}/3 habits logged`}
                    className={`flex h-12 flex-col items-center justify-center rounded-xl text-[11px] font-semibold ${bg}`}
                  >
                    <span>{d.label}</span>
                    <span className="text-[9px] font-normal opacity-80">{d.count}/3</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
