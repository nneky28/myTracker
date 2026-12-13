"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bell,
  Check,
  Clock,
  Droplets,
  Flame,
  Heart,
  Leaf,
  Moon,
  Scale,
  ShieldAlert,
  Sparkles,
  Target,
  TrendingDown,
  User,
  Utensils,
} from "lucide-react";
import { useWellness } from "@/lib/store";
import {
  ACTIVITY_LABELS,
  ACTIVITY_MULTIPLIERS,
  calculateAgeYears,
  calculateDailyTargets,
} from "@/lib/nutrition-engine";
import type {
  ActivityLevel,
  BiologicalSex,
  PrimaryGoal,
  SafetyFlag,
  UnitSystem,
} from "@/types/wellness";

const GOAL_OPTIONS: {
  value: PrimaryGoal;
  label: string;
  desc: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}[] = [
  {
    value: "lose_weight",
    label: "Lose weight",
    desc: "Steady, conservative daily energy guidance",
    icon: TrendingDown,
  },
  {
    value: "reduce_body_fat",
    label: "Reduce body fat",
    desc: "Prioritise protein and gradual, sustainable change",
    icon: Flame,
  },
  {
    value: "maintain_weight",
    label: "Maintain weight",
    desc: "Stay balanced around maintenance energy",
    icon: Scale,
  },
  {
    value: "build_muscle",
    label: "Build muscle",
    desc: "Support strength training with adequate fuel",
    icon: Activity,
  },
  {
    value: "improve_fitness",
    label: "Improve fitness",
    desc: "Build consistent movement and energy habits",
    icon: Heart,
  },
  {
    value: "improve_eating_habits",
    label: "Improve eating habits",
    desc: "Understand nutrition calmly without pressure",
    icon: Utensils,
  },
];

const DIET_PRESETS = [
  "Nigerian & balanced",
  "High protein",
  "Pescatarian",
  "Vegetarian",
  "Halal",
  "Low carb",
];

const COMMON_ALLERGIES = ["Peanuts", "Shellfish", "Dairy", "Eggs", "Gluten", "Soy", "Tree nuts"];

const EXERCISE_TIMES = [
  { value: "06:30", label: "Early morning" },
  { value: "12:30", label: "Midday" },
  { value: "18:00", label: "Evening" },
  { value: "flexible", label: "Flexible" },
];

const SAFETY_OPTIONS: { value: SafetyFlag; label: string; helper: string }[] = [
  {
    value: "pregnancy",
    label: "Currently pregnant",
    helper: "Avoids calorie deficits and encourages clinical guidance",
  },
  {
    value: "breastfeeding",
    label: "Currently breastfeeding",
    helper: "Prioritises adequate energy and hydration",
  },
  {
    value: "medical_condition",
    label: "Managing a medical condition affecting nutrition",
    helper: "Displays conservative guidance reminders",
  },
  {
    value: "eating_disorder_history",
    label: "History of or current disordered eating concerns",
    helper: "Avoids restrictive targets and keeps tone supportive",
  },
];

const STEPS = [
  { id: 1, short: "Personal", title: "Tell us a little about you" },
  { id: 2, short: "Body", title: "Your starting point" },
  { id: 3, short: "Goals", title: "What are you focusing on?" },
  { id: 4, short: "Activity", title: "Your everyday movement" },
  { id: 5, short: "Diet", title: "Food preferences & allergies" },
  { id: 6, short: "Lifestyle", title: "Routine, reminders & safety" },
  { id: 7, short: "Targets", title: "Review your personalised targets" },
];

export default function OnboardingPage() {
  const router = useRouter();
  const {
    state,
    hydrated,
    auth,
    today,
    updateProfile,
    updatePreferences,
    addGoal,
    updateGoal,
    addWeight,
    addMeasurement,
    showToast,
  } = useWellness();
  const p = state.profile;
  const didSyncProfile = useRef(false);

  const [step, setStep] = useState(Math.min(7, Math.max(1, p.onboardingStep || 1)));
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Step 1: Personal
  const [displayName, setDisplayName] = useState(p.displayName);
  const [dateOfBirth, setDateOfBirth] = useState(p.dateOfBirth);
  const [biologicalSex, setBiologicalSex] = useState<BiologicalSex>(p.biologicalSex);
  const [unitSystem, setUnitSystem] = useState<UnitSystem>(p.unitSystem);
  const [heightCm, setHeightCm] = useState(String(p.heightCm));
  const [timezone, setTimezone] = useState(p.timezone);

  // Step 2: Body + optional measurements
  const [currentWeightKg, setCurrentWeightKg] = useState(String(p.currentWeightKg));
  const [startingWeightKg, setStartingWeightKg] = useState(String(p.startingWeightKg));
  const [targetWeightKg, setTargetWeightKg] = useState(String(p.targetWeightKg));
  const [measurementDate, setMeasurementDate] = useState(today);
  const [showMeasurements, setShowMeasurements] = useState(false);
  const [waistCm, setWaistCm] = useState("");
  const [hipsCm, setHipsCm] = useState("");
  const [chestCm, setChestCm] = useState("");

  // Step 3 & 4: Goals & Activity
  const [primaryGoal, setPrimaryGoal] = useState<PrimaryGoal>(p.primaryGoal);
  const [secondaryGoals, setSecondaryGoals] = useState<PrimaryGoal[]>(p.secondaryGoals);
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(p.activityLevel);

  // Step 5: Dietary preferences
  const [dietType, setDietType] = useState(p.dietType);
  const [allergies, setAllergies] = useState<string[]>(p.allergies);
  const [customAllergy, setCustomAllergy] = useState("");
  const [avoidText, setAvoidText] = useState(p.foodsToAvoid.join(", "));
  const [mealFrequency, setMealFrequency] = useState<number>(p.mealFrequency || 3);

  // Step 6: Lifestyle & Safety
  const [preferredExerciseTime, setPreferredExerciseTime] = useState(
    p.preferredExerciseTime || "06:30"
  );
  const [sleepBed, setSleepBed] = useState(p.sleepScheduleBedtime || "22:30");
  const [sleepWake, setSleepWake] = useState(p.sleepScheduleWake || "06:30");
  const [fastingEnabled, setFastingEnabled] = useState(p.fastingEnabled);
  const [safetyFlags, setSafetyFlags] = useState<SafetyFlag[]>(p.safetyFlags);
  const [remindMeals, setRemindMeals] = useState(
    state.preferences.reminders.find((r) => r.type === "meal")?.enabled ?? true
  );
  const [remindWater, setRemindWater] = useState(
    state.preferences.reminders.find((r) => r.type === "hydration")?.enabled ?? true
  );
  const [remindWeight, setRemindWeight] = useState(
    state.preferences.reminders.find((r) => r.type === "weight")?.enabled ?? true
  );

  // Step 7: Overrides
  const [customCalories, setCustomCalories] = useState<string>("");
  const [customWater, setCustomWater] = useState<string>("");

  useEffect(() => {
    if (!hydrated || auth.authLoading) return;
    if (auth.isSupabaseReady && !auth.userId) {
      router.replace("/welcome");
      return;
    }
    if (!didSyncProfile.current) {
      didSyncProfile.current = true;
      setDisplayName(p.displayName);
      setDateOfBirth(p.dateOfBirth);
      setBiologicalSex(p.biologicalSex);
      setUnitSystem(p.unitSystem);
      setHeightCm(String(p.heightCm));
      setTimezone(p.timezone);
      setCurrentWeightKg(String(p.currentWeightKg));
      setStartingWeightKg(String(p.startingWeightKg));
      setTargetWeightKg(String(p.targetWeightKg));
      setPrimaryGoal(p.primaryGoal);
      setSecondaryGoals(p.secondaryGoals);
      setActivityLevel(p.activityLevel);
      setDietType(p.dietType);
      setAllergies(p.allergies);
      setAvoidText(p.foodsToAvoid.join(", "));
      setMealFrequency(p.mealFrequency || 3);
      setPreferredExerciseTime(p.preferredExerciseTime || "06:30");
      setSleepBed(p.sleepScheduleBedtime || "22:30");
      setSleepWake(p.sleepScheduleWake || "06:30");
      setFastingEnabled(p.fastingEnabled);
      setSafetyFlags(p.safetyFlags);
      setStep(Math.min(7, Math.max(1, p.onboardingStep || 1)));
    }
  }, [hydrated, auth.authLoading, auth.isSupabaseReady, auth.userId, p, router]);

  const parsedAge = useMemo(() => calculateAgeYears(dateOfBirth), [dateOfBirth]);
  const parsedWeight = parseFloat(currentWeightKg) || 75;
  const parsedHeight = parseFloat(heightCm) || 165;

  const targets = useMemo(
    () =>
      calculateDailyTargets({
        weightKg: parsedWeight,
        heightCm: parsedHeight,
        dateOfBirth,
        biologicalSex,
        activityLevel,
        primaryGoal,
        safetyFlags,
      }),
    [parsedWeight, parsedHeight, dateOfBirth, biologicalSex, activityLevel, primaryGoal, safetyFlags]
  );

  const effectiveCalories = parseInt(customCalories, 10) || targets.calorieTarget;
  const effectiveWater = parseInt(customWater, 10) || targets.waterMl;

  const validateCurrentStep = (): boolean => {
    setErrorMsg(null);
    if (step === 1) {
      if (!displayName.trim()) {
        setErrorMsg("Please enter your name so we can personalise your companion.");
        return false;
      }
      const h = parseFloat(heightCm);
      if (Number.isNaN(h) || h < 100 || h > 250) {
        setErrorMsg("Please enter a valid height between 100 cm and 250 cm.");
        return false;
      }
    }
    if (step === 2) {
      const w = parseFloat(currentWeightKg);
      if (Number.isNaN(w) || w < 30 || w > 350) {
        setErrorMsg("Please enter a valid current weight between 30 kg and 350 kg.");
        return false;
      }
    }
    return true;
  };

  const persistProgress = (nextStep: number) => {
    const allAllergies = [
      ...allergies,
      ...customAllergy
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    ];

    updateProfile({
      displayName: displayName.trim() || "Friend",
      dateOfBirth,
      biologicalSex,
      unitSystem,
      heightCm: parseFloat(heightCm) || p.heightCm,
      timezone,
      currentWeightKg: parseFloat(currentWeightKg) || p.currentWeightKg,
      startingWeightKg: parseFloat(startingWeightKg) || parseFloat(currentWeightKg) || p.startingWeightKg,
      targetWeightKg: parseFloat(targetWeightKg) || p.targetWeightKg,
      primaryGoal,
      secondaryGoals,
      activityLevel,
      dietType: dietType.trim() || "Nigerian & balanced",
      allergies: Array.from(new Set(allAllergies)),
      foodsToAvoid: avoidText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      mealFrequency,
      preferredExerciseTime,
      sleepScheduleBedtime: sleepBed,
      sleepScheduleWake: sleepWake,
      fastingEnabled,
      safetyFlags,
      onboardingStep: nextStep,
    });

    updatePreferences({
      reminders: state.preferences.reminders.map((r) => {
        if (r.type === "meal") return { ...r, enabled: remindMeals };
        if (r.type === "hydration") return { ...r, enabled: remindWater };
        if (r.type === "weight") return { ...r, enabled: remindWeight };
        return r;
      }),
    });
  };

  const handleNext = () => {
    if (!validateCurrentStep()) return;
    const next = Math.min(7, step + 1);
    persistProgress(next);
    setStep(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleBack = () => {
    setErrorMsg(null);
    const prev = Math.max(1, step - 1);
    persistProgress(prev);
    setStep(prev);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleJumpToStep = (targetStep: number) => {
    if (targetStep === step) return;
    if (targetStep > step && !validateCurrentStep()) return;
    persistProgress(targetStep);
    setStep(targetStep);
  };

  const handleSaveAndExit = () => {
    persistProgress(step);
    showToast("Onboarding progress saved — resume anytime");
    router.push("/");
  };

  const handleComplete = () => {
    persistProgress(7);
    updateProfile({ onboardingCompleted: true });

    // Record baseline weight if different from latest or if user updated it
    const cw = parseFloat(currentWeightKg);
    if (!Number.isNaN(cw) && cw >= 30 && cw <= 350) {
      const latest = state.weightLogs[0];
      if (!latest || Math.abs(latest.weightKg - cw) >= 0.05) {
        addWeight(cw, measurementDate, "Onboarding check-in");
      }
    }

    // Record optional baseline measurements if entered
    if (waistCm || hipsCm || chestCm) {
      addMeasurement({
        loggedAt: new Date().toISOString(),
        localDate: measurementDate,
        waistCm: waistCm ? parseFloat(waistCm) : undefined,
        hipsCm: hipsCm ? parseFloat(hipsCm) : undefined,
        chestCm: chestCm ? parseFloat(chestCm) : undefined,
        note: "Onboarding baseline",
      });
    }

    // Preserve previous active nutrition goal in history (do not overwrite)
    const existingNutrition = state.goals.find(
      (g) => g.goalType === "nutrition" && g.status === "active"
    );
    if (existingNutrition) {
      updateGoal(existingNutrition.id, { status: "completed", effectiveTo: today });
    }
    addGoal({
      goalType: "nutrition",
      title: "Personalised daily nutrition target",
      status: "active",
      effectiveFrom: today,
      dailyCalorieTarget: effectiveCalories,
      proteinTargetG: targets.proteinG,
      carbsTargetG: targets.carbsG,
      fatTargetG: targets.fatG,
      fibreTargetG: targets.fibreG,
      note: "Calculated via Mifflin-St Jeor and reviewed during onboarding.",
    });

    // Update or create hydration goal
    const existingHydration = state.goals.find(
      (g) => g.goalType === "hydration" && g.status === "active"
    );
    if (existingHydration) {
      updateGoal(existingHydration.id, { dailyWaterTargetMl: effectiveWater });
    } else {
      addGoal({
        goalType: "hydration",
        title: "Daily hydration goal",
        status: "active",
        effectiveFrom: today,
        dailyWaterTargetMl: effectiveWater,
      });
    }

    // Update body goal if target weight provided
    const tw = parseFloat(targetWeightKg);
    const existingBody = state.goals.find((g) => g.goalType === "body" && g.status === "active");
    if (!Number.isNaN(tw) && tw > 30) {
      if (existingBody) {
        updateGoal(existingBody.id, { targetWeightKg: tw });
      } else {
        addGoal({
          goalType: "body",
          title: "Steady weight goal",
          status: "active",
          effectiveFrom: today,
          targetWeightKg: tw,
        });
      }
    }

    showToast("Your personalised targets are ready");
    router.push("/");
  };

  const toggleSecondary = (g: PrimaryGoal) => {
    if (g === primaryGoal) return;
    setSecondaryGoals((prev) => (prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]));
  };

  const toggleAllergy = (a: string) => {
    setAllergies((prev) => (prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]));
  };

  const toggleSafety = (f: SafetyFlag) => {
    setSafetyFlags((prev) => (prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]));
  };

  const currentStepMeta = STEPS[step - 1];

  if (!hydrated || auth.authLoading || (auth.isSupabaseReady && !auth.userId)) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 text-ink">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-forest text-white shadow-soft">
          <Leaf size={22} />
        </div>
        <p className="mt-4 text-[13px] font-medium text-muted">Preparing your setup...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-canvas text-ink">
      {/* Clean Distraction-Free Top Bar */}
      <header className="sticky top-0 z-20 border-b border-line bg-[#FBFBF7]/90 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest text-white">
              <Leaf size={18} />
            </div>
            <div>
              <p className="text-[15px] font-semibold leading-none tracking-tight">
                myfit<span className="text-forest">.</span>
              </p>
              <p className="mt-0.5 text-[9px] tracking-[0.18em] text-muted">SETUP</p>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <span className="hidden text-[12px] text-muted sm:inline">
              Step {step} of {STEPS.length}
            </span>
            {p.onboardingCompleted && (
              <button
                type="button"
                onClick={handleSaveAndExit}
                className="rounded-xl border border-line bg-white px-3.5 py-1.5 text-[12px] font-medium text-muted transition hover:border-sage hover:text-ink"
              >
                Save & exit
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-4 pb-16 pt-7 sm:px-6 sm:pt-10">
        {/* Interactive 7-Step Progress Rail */}
        <nav aria-label="Onboarding steps" className="mb-7">
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {STEPS.map((s) => {
              const isDone = s.id < step;
              const isCurrent = s.id === step;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleJumpToStep(s.id)}
                  className="group flex flex-col items-center gap-1.5 text-center"
                >
                  <div
                    className={`h-2 w-full rounded-full transition-all ${
                      isCurrent
                        ? "bg-forest"
                        : isDone
                        ? "bg-[#7FA18B]"
                        : "bg-[#E2E7DF] group-hover:bg-[#CFD8CB]"
                    }`}
                  />
                  <span
                    className={`hidden text-[10px] font-medium sm:block ${
                      isCurrent ? "font-semibold text-forest" : isDone ? "text-ink" : "text-muted"
                    }`}
                  >
                    {s.short}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Main Card */}
        <div className="rounded-[28px] border border-line bg-white p-6 shadow-soft sm:p-9">
          <div className="mb-6">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF3EC] px-3 py-1 text-[11px] font-semibold text-forest">
              Step {step} of {STEPS.length} · {currentStepMeta.short}
            </span>
            <h1 className="mt-3 text-[24px] font-semibold tracking-[-0.03em] text-ink sm:text-[28px]">
              {currentStepMeta.title}
            </h1>
          </div>

          {errorMsg && (
            <div className="mb-5 flex items-center gap-2.5 rounded-2xl border border-[#EBCBCB] bg-[#FDF4F4] px-4 py-3 text-[12px] text-[#9A3C3C]">
              <AlertCircle size={16} className="shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* STEP 1: PERSONAL INFORMATION */}
          {step === 1 && (
            <div className="space-y-5">
              <p className="text-[13px] leading-relaxed text-muted">
                We use these details to personalise your greeting, respect your local midnight
                boundaries, and calculate your initial Mifflin-St Jeor energy estimate.
              </p>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[12px] font-semibold text-ink">
                    What should we call you?
                  </label>
                  <div className="relative">
                    <User
                      size={15}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                    />
                    <input
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Your first name"
                      className="w-full rounded-xl border border-line bg-canvas py-2.5 pl-10 pr-3.5 text-[13px] outline-none transition focus:border-forest focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 flex items-center justify-between text-[12px] font-semibold text-ink">
                    <span>Date of birth</span>
                    <span className="font-normal text-muted">Age {parsedAge}</span>
                  </label>
                  <input
                    type="date"
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                    className="w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-[13px] outline-none transition focus:border-forest focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-[12px] font-semibold text-ink">
                  Biological sex{" "}
                  <span className="font-normal text-muted">(used for the metabolic equation)</span>
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {(
                    [
                      { value: "female", label: "Female" },
                      { value: "male", label: "Male" },
                    ] as const
                  ).map((opt) => {
                    const selected = biologicalSex === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setBiologicalSex(opt.value)}
                        className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-[13px] font-semibold transition ${
                          selected
                            ? "border-forest bg-[#EFF4EC] text-forest"
                            : "border-line bg-canvas/50 text-ink hover:border-sage"
                        }`}
                      >
                        <span>{opt.label}</span>
                        {selected && <Check size={16} />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-[12px] font-semibold text-ink">Height</label>
                  <div className="relative">
                    <input
                      type="number"
                      min="100"
                      max="250"
                      value={heightCm}
                      onChange={(e) => setHeightCm(e.target.value)}
                      className="w-full rounded-xl border border-line bg-canvas py-2.5 pl-3.5 pr-11 text-[13px] outline-none transition focus:border-forest focus:bg-white"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[12px] font-medium text-muted">
                      cm
                    </span>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-[12px] font-semibold text-ink">
                    Preferred units
                  </label>
                  <select
                    value={unitSystem}
                    onChange={(e) => setUnitSystem(e.target.value as UnitSystem)}
                    className="w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-[13px] outline-none focus:border-forest focus:bg-white"
                  >
                    <option value="metric">Metric (kg, cm, ml)</option>
                    <option value="imperial">Imperial (lb, in, oz)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-[12px] font-semibold text-ink">
                    Time zone
                  </label>
                  <select
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    className="w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-[13px] outline-none focus:border-forest focus:bg-white"
                  >
                    <option value="Africa/Lagos">Africa/Lagos (WAT)</option>
                    <option value="Europe/London">Europe/London</option>
                    <option value="America/New_York">America/New_York</option>
                    <option value="America/Chicago">America/Chicago</option>
                    <option value="UTC">UTC</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: BODY INFORMATION */}
          {step === 2 && (
            <div className="space-y-5">
              <p className="text-[13px] leading-relaxed text-muted">
                Record your current weight and optional target reference. You can update these at
                any time without losing historical records.
              </p>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-[12px] font-semibold text-ink">
                    Current weight
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      step="0.1"
                      min="30"
                      max="350"
                      value={currentWeightKg}
                      onChange={(e) => setCurrentWeightKg(e.target.value)}
                      className="w-full rounded-xl border border-line bg-canvas py-2.5 pl-3.5 pr-11 text-[14px] font-semibold outline-none focus:border-forest focus:bg-white"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[12px] text-muted">
                      kg
                    </span>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-[12px] font-semibold text-ink">
                    Starting weight <span className="font-normal text-muted">(opt.)</span>
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      step="0.1"
                      value={startingWeightKg}
                      onChange={(e) => setStartingWeightKg(e.target.value)}
                      className="w-full rounded-xl border border-line bg-canvas py-2.5 pl-3.5 pr-11 text-[14px] outline-none focus:border-forest focus:bg-white"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[12px] text-muted">
                      kg
                    </span>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-[12px] font-semibold text-ink">
                    Goal weight <span className="font-normal text-muted">(opt.)</span>
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      step="0.1"
                      value={targetWeightKg}
                      onChange={(e) => setTargetWeightKg(e.target.value)}
                      className="w-full rounded-xl border border-line bg-canvas py-2.5 pl-3.5 pr-11 text-[14px] outline-none focus:border-forest focus:bg-white"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[12px] text-muted">
                      kg
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[12px] font-semibold text-ink">
                    Measurement date
                  </label>
                  <input
                    type="date"
                    value={measurementDate}
                    onChange={(e) => setMeasurementDate(e.target.value)}
                    className="w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-[13px] outline-none focus:border-forest focus:bg-white"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={() => setShowMeasurements((v) => !v)}
                    className="w-full rounded-xl border border-dashed border-sage bg-[#F5F8F4] px-4 py-2.5 text-[12px] font-semibold text-forest transition hover:bg-[#EAF1E8]"
                  >
                    {showMeasurements
                      ? "Hide optional body measurements"
                      : "+ Add optional waist / hips / chest"}
                  </button>
                </div>
              </div>

              {showMeasurements && (
                <div className="grid gap-3 rounded-2xl border border-line bg-canvas/60 p-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">
                      Waist (cm)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={waistCm}
                      onChange={(e) => setWaistCm(e.target.value)}
                      placeholder="e.g. 88"
                      className="w-full rounded-xl border border-line bg-white px-3 py-2 text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">
                      Hips (cm)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={hipsCm}
                      onChange={(e) => setHipsCm(e.target.value)}
                      placeholder="e.g. 106"
                      className="w-full rounded-xl border border-line bg-white px-3 py-2 text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">
                      Chest / bust (cm)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={chestCm}
                      onChange={(e) => setChestCm(e.target.value)}
                      placeholder="e.g. 96"
                      className="w-full rounded-xl border border-line bg-white px-3 py-2 text-[13px]"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 3: GOALS */}
          {step === 3 && (
            <div className="space-y-5">
              <p className="text-[13px] leading-relaxed text-muted">
                Choose one primary focus to guide your initial energy estimate, plus any secondary
                goals you care about.
              </p>

              <div className="grid gap-3 sm:grid-cols-2">
                {GOAL_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const selected = primaryGoal === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setPrimaryGoal(opt.value)}
                      className={`flex items-start gap-3.5 rounded-2xl border p-4 text-left transition ${
                        selected
                          ? "border-forest bg-[#EFF4EC] shadow-sm"
                          : "border-line bg-canvas/40 hover:border-sage"
                      }`}
                    >
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          selected ? "bg-forest text-white" : "bg-white text-forest"
                        }`}
                      >
                        <Icon size={17} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-semibold text-ink">{opt.label}</p>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{opt.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-2xl border border-line bg-canvas/40 p-4">
                <p className="text-[12px] font-semibold text-ink">
                  Optional secondary goals
                </p>
                <p className="mt-0.5 text-[11px] text-muted">Select any additional areas to track</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {GOAL_OPTIONS.filter((o) => o.value !== primaryGoal).map((opt) => {
                    const active = secondaryGoals.includes(opt.value);
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => toggleSecondary(opt.value)}
                        className={`rounded-full px-3.5 py-1.5 text-[11px] font-semibold transition ${
                          active
                            ? "bg-forest text-white"
                            : "border border-line bg-white text-muted hover:border-sage hover:text-ink"
                        }`}
                      >
                        {active ? "✓ " : "+ "}
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: ACTIVITY LEVEL */}
          {step === 4 && (
            <div className="space-y-3">
              <p className="mb-2 text-[13px] leading-relaxed text-muted">
                Choose the option that best matches a typical week. This sets your maintenance
                energy multiplier.
              </p>
              {(Object.keys(ACTIVITY_LABELS) as ActivityLevel[]).map((level) => {
                const info = ACTIVITY_LABELS[level];
                const selected = activityLevel === level;
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setActivityLevel(level)}
                    className={`flex w-full items-center justify-between gap-4 rounded-2xl border p-4 text-left transition ${
                      selected
                        ? "border-forest bg-[#EFF4EC]"
                        : "border-line bg-canvas/40 hover:border-sage"
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-[14px] font-semibold text-ink">{info.label}</p>
                        <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-forest">
                          ×{ACTIVITY_MULTIPLIERS[level]}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[12px] text-muted">{info.description}</p>
                    </div>
                    <div
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                        selected
                          ? "border-forest bg-forest text-white"
                          : "border-line bg-white"
                      }`}
                    >
                      {selected && <Check size={13} />}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* STEP 5: DIETARY PREFERENCES */}
          {step === 5 && (
            <div className="space-y-5">
              <p className="text-[13px] leading-relaxed text-muted">
                Tell us how you like to eat so your food diary and future suggestions feel relevant
                and respectful of your preferences.
              </p>

              <div>
                <label className="mb-2 block text-[12px] font-semibold text-ink">
                  Eating style
                </label>
                <div className="mb-2.5 flex flex-wrap gap-2">
                  {DIET_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setDietType(preset)}
                      className={`rounded-full px-3.5 py-1.5 text-[11px] font-semibold transition ${
                        dietType === preset
                          ? "bg-forest text-white"
                          : "border border-line bg-canvas text-muted hover:border-sage hover:text-ink"
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <input
                  value={dietType}
                  onChange={(e) => setDietType(e.target.value)}
                  placeholder="Or type your own eating style..."
                  className="w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-[13px] outline-none focus:border-forest focus:bg-white"
                />
              </div>

              <div>
                <label className="mb-2 block text-[12px] font-semibold text-ink">
                  Allergies & restrictions <span className="font-normal text-muted">(optional)</span>
                </label>
                <div className="mb-2.5 flex flex-wrap gap-2">
                  {COMMON_ALLERGIES.map((a) => {
                    const active = allergies.includes(a);
                    return (
                      <button
                        key={a}
                        type="button"
                        onClick={() => toggleAllergy(a)}
                        className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
                          active
                            ? "bg-forest text-white"
                            : "border border-line bg-canvas text-muted hover:border-sage"
                        }`}
                      >
                        {active ? "✓ " : "+ "}
                        {a}
                      </button>
                    );
                  })}
                </div>
                <input
                  value={customAllergy}
                  onChange={(e) => setCustomAllergy(e.target.value)}
                  placeholder="Any other allergies (comma separated)"
                  className="w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-[13px] outline-none focus:border-forest focus:bg-white"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-[1.4fr_1fr]">
                <div>
                  <label className="mb-1.5 block text-[12px] font-semibold text-ink">
                    Foods you prefer to avoid <span className="font-normal text-muted">(opt.)</span>
                  </label>
                  <input
                    value={avoidText}
                    onChange={(e) => setAvoidText(e.target.value)}
                    placeholder="e.g. pork, sugary sodas"
                    className="w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-[13px] outline-none focus:border-forest focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[12px] font-semibold text-ink">
                    Typical meals / day
                  </label>
                  <div className="flex items-center justify-between rounded-xl border border-line bg-canvas px-2 py-1.5">
                    {[2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setMealFrequency(n)}
                        className={`flex-1 rounded-lg py-1.5 text-[12px] font-semibold transition ${
                          mealFrequency === n ? "bg-forest text-white" : "text-muted hover:text-ink"
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 6: LIFESTYLE, REMINDERS & SAFETY */}
          {step === 6 && (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 flex items-center gap-1.5 text-[12px] font-semibold text-ink">
                    <Clock size={14} className="text-forest" /> Preferred movement time
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {EXERCISE_TIMES.map((t) => (
                      <button
                        key={t.value}
                        type="button"
                        onClick={() => setPreferredExerciseTime(t.value)}
                        className={`rounded-xl border px-3 py-2 text-[12px] font-medium transition ${
                          preferredExerciseTime === t.value
                            ? "border-forest bg-[#EFF4EC] font-semibold text-forest"
                            : "border-line bg-canvas text-muted"
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-2 flex items-center gap-1.5 text-[12px] font-semibold text-ink">
                    <Moon size={14} className="text-forest" /> Typical sleep schedule
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <span className="mb-1 block text-[10px] text-muted">Bedtime</span>
                      <input
                        type="time"
                        value={sleepBed}
                        onChange={(e) => setSleepBed(e.target.value)}
                        className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-[12px]"
                      />
                    </div>
                    <div>
                      <span className="mb-1 block text-[10px] text-muted">Wake time</span>
                      <input
                        type="time"
                        value={sleepWake}
                        onChange={(e) => setSleepWake(e.target.value)}
                        className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-[12px]"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-line bg-canvas/40 p-4">
                <p className="flex items-center gap-1.5 text-[12px] font-semibold text-ink">
                  <Bell size={14} className="text-forest" /> Gentle reminders (optional)
                </p>
                <div className="mt-3 grid gap-2 sm:grid-cols-3">
                  {[
                    { label: "Meal check-in", val: remindMeals, set: setRemindMeals },
                    { label: "Water reminder", val: remindWater, set: setRemindWater },
                    { label: "Weekly weigh-in", val: remindWeight, set: setRemindWeight },
                  ].map((item) => (
                    <label
                      key={item.label}
                      className="flex cursor-pointer items-center justify-between rounded-xl border border-line bg-white px-3 py-2.5 text-[12px]"
                    >
                      <span>{item.label}</span>
                      <input
                        type="checkbox"
                        checked={item.val}
                        onChange={(e) => item.set(e.target.checked)}
                        className="h-4 w-4 accent-forest"
                      />
                    </label>
                  ))}
                </div>
              </div>

              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-line bg-canvas/50 p-4 text-[13px]">
                <div>
                  <p className="font-semibold text-ink">Enable optional intermittent fasting</p>
                  <p className="text-[11px] text-muted">
                    Completely optional—never required for weight loss or health goals.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={fastingEnabled}
                  onChange={(e) => setFastingEnabled(e.target.checked)}
                  className="h-4 w-4 shrink-0 accent-forest"
                />
              </label>

              <div className="rounded-2xl border border-line bg-[#FBFBF7] p-4">
                <p className="flex items-center gap-2 text-[12px] font-semibold text-ink">
                  <ShieldAlert size={15} className="text-forest" />
                  Safety check — do any of these apply to you?
                </p>
                <p className="mt-0.5 text-[11px] text-muted">
                  Helps us avoid aggressive calorie targets and show supportive guidance.
                </p>
                <div className="mt-3 space-y-2">
                  {SAFETY_OPTIONS.map((opt) => (
                    <label
                      key={opt.value}
                      className="flex cursor-pointer items-start gap-2.5 rounded-xl bg-white p-2.5 text-[12px]"
                    >
                      <input
                        type="checkbox"
                        checked={safetyFlags.includes(opt.value)}
                        onChange={() => toggleSafety(opt.value)}
                        className="mt-0.5 h-4 w-4 accent-forest"
                      />
                      <div>
                        <p className="font-medium text-ink">{opt.label}</p>
                        <p className="text-[11px] text-muted">{opt.helper}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 7: TARGET REVIEW */}
          {step === 7 && (
            <div className="space-y-5">
              <p className="text-[13px] leading-relaxed text-muted">
                Estimated deterministically with the Mifflin-St Jeor equation. These are starting
                estimates—not medical prescriptions—and you can fine-tune them below or anytime in
                Goals.
              </p>

              {targets.hasSafetyNotice && (
                <div className="flex gap-3 rounded-2xl border border-[#DFC9A6] bg-[#FDF8EE] p-4 text-[12px] text-[#7A5724]">
                  <AlertCircle size={18} className="shrink-0" />
                  <p>{targets.safetyMessage}</p>
                </div>
              )}

              {/* Hero Target Cards */}
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-line bg-canvas/70 p-4">
                  <p className="text-[11px] font-medium text-muted">Estimated BMR</p>
                  <p className="mt-1 text-[24px] font-semibold tracking-tight text-ink">
                    {targets.bmr.toLocaleString()}{" "}
                    <span className="text-[12px] font-normal text-muted">kcal</span>
                  </p>
                  <p className="mt-1 text-[10px] text-muted">Resting energy estimate</p>
                </div>

                <div className="rounded-2xl border border-line bg-canvas/70 p-4">
                  <p className="text-[11px] font-medium text-muted">Maintenance</p>
                  <p className="mt-1 text-[24px] font-semibold tracking-tight text-ink">
                    {targets.maintenanceCalories.toLocaleString()}{" "}
                    <span className="text-[12px] font-normal text-muted">kcal</span>
                  </p>
                  <p className="mt-1 text-[10px] text-muted">
                    {ACTIVITY_LABELS[activityLevel].label}
                  </p>
                </div>

                <div className="rounded-2xl bg-forest p-4 text-white">
                  <p className="text-[11px] text-[#C6D5C9]">Daily target</p>
                  <p className="mt-1 text-[24px] font-semibold tracking-tight">
                    {effectiveCalories.toLocaleString()}{" "}
                    <span className="text-[12px] font-normal text-[#C6D5C9]">kcal</span>
                  </p>
                  <p className="mt-1 text-[10px] text-[#C6D5C9]">
                    Suggested range: {targets.calorieRangeMin}–{targets.calorieRangeMax}
                  </p>
                </div>
              </div>

              {/* Macro & Hydration Summary */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-line bg-white p-4">
                  <p className="text-[12px] font-semibold text-ink">Daily macro targets</p>
                  <div className="mt-3 grid grid-cols-4 gap-2 text-center">
                    {[
                      { label: "Protein", val: `${targets.proteinG}g` },
                      { label: "Carbs", val: `${targets.carbsG}g` },
                      { label: "Fat", val: `${targets.fatG}g` },
                      { label: "Fibre", val: `${targets.fibreG}g` },
                    ].map((m) => (
                      <div key={m.label} className="rounded-xl bg-[#F4F6F1] py-2.5">
                        <p className="text-[15px] font-semibold text-forest">{m.val}</p>
                        <p className="text-[10px] text-muted">{m.label}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col justify-between rounded-2xl border border-line bg-white p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[12px] font-semibold text-ink">Hydration & weight goal</p>
                      <p className="mt-1 flex items-center gap-1.5 text-[13px] text-forest">
                        <Droplets size={14} /> {(effectiveWater / 1000).toFixed(1)} L / day (
                        {effectiveWater} ml)
                      </p>
                    </div>
                    <Target size={18} className="text-forest" />
                  </div>
                  <p className="mt-2 text-[12px] text-muted">
                    Current: <strong>{parsedWeight} kg</strong> → Goal reference:{" "}
                    <strong>{targetWeightKg || parsedWeight} kg</strong>
                  </p>
                </div>
              </div>

              {/* Optional Manual Adjustment */}
              <div className="rounded-2xl border border-line bg-canvas/50 p-4">
                <p className="text-[12px] font-semibold text-ink">
                  Want to adjust these estimates? (Optional)
                </p>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">
                      Daily calorie target (kcal)
                    </label>
                    <input
                      type="number"
                      min="1200"
                      max="4500"
                      step="10"
                      placeholder={String(targets.calorieTarget)}
                      value={customCalories}
                      onChange={(e) => setCustomCalories(e.target.value)}
                      className="w-full rounded-xl border border-line bg-white px-3.5 py-2 text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">
                      Daily water target (ml)
                    </label>
                    <input
                      type="number"
                      min="1000"
                      max="5000"
                      step="100"
                      placeholder={String(targets.waterMl)}
                      value={customWater}
                      onChange={(e) => setCustomWater(e.target.value)}
                      className="w-full rounded-xl border border-line bg-white px-3.5 py-2 text-[13px]"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Footer Navigation */}
          <div className="mt-8 flex items-center justify-between border-t border-line pt-6">
            <button
              type="button"
              onClick={handleBack}
              disabled={step === 1}
              className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-4 py-2.5 text-[13px] font-semibold text-ink transition hover:bg-canvas disabled:opacity-40"
            >
              <ArrowLeft size={15} /> Back
            </button>

            {step < 7 ? (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-6 py-2.5 text-[13px] font-semibold text-white transition hover:bg-[#1B3C2E]"
              >
                Continue <ArrowRight size={15} />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleComplete}
                className="inline-flex items-center gap-2 rounded-xl bg-forest px-6 py-2.5 text-[13px] font-semibold text-white transition hover:bg-[#1B3C2E]"
              >
                <Sparkles size={15} /> Complete setup & open dashboard
              </button>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
