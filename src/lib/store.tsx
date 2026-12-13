"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type {
  AppDataState,
  BodyMeasurementLog,
  DailyTargets,
  FastingSession,
  FoodRecord,
  MealEntry,
  MealPlanEntry,
  RecipeRecord,
  SleepLog,
  UserPreferences,
  UserProfile,
  WaterLog,
  WeightLog,
  WellnessGoal,
  WorkoutLog,
} from "@/types/wellness";
import { CURATED_FOODS } from "@/data/foods";
import {
  calculateDailyTargets,
  getLocalDateString,
} from "@/lib/nutrition-engine";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { idbGet, idbSet, queueList, queuePush, type QueuedSyncOp } from "@/lib/idb";
import {
  flushSyncQueue,
  newUuid,
  pullRemoteState,
  type SyncStatus,
} from "@/lib/supabase/sync-service";

const STORAGE_KEY_PREFIX = "myfit_companion_state_v2";

function buildEmptyState(userId = "local-user", displayName = "", email?: string): AppDataState {
  const timezone = "Africa/Lagos";

  const profile: UserProfile = {
    id: userId,
    email,
    displayName,
    dateOfBirth: "1995-01-01",
    biologicalSex: "female",
    heightCm: 165,
    currentWeightKg: 70,
    startingWeightKg: 70,
    targetWeightKg: 65,
    unitSystem: "metric",
    timezone,
    primaryGoal: "lose_weight",
    secondaryGoals: [],
    activityLevel: "lightly_active",
    dietType: "Nigerian & balanced",
    allergies: [],
    foodsToAvoid: [],
    mealFrequency: 3,
    preferredExerciseTime: "07:00",
    sleepScheduleBedtime: "22:30",
    sleepScheduleWake: "06:30",
    fastingEnabled: true,
    safetyFlags: [],
    onboardingCompleted: false,
    onboardingStep: 1,
  };

  return {
    profile,
    preferences: {
      waterContainersMl: [150, 250, 330, 500],
      startOfWeek: "monday",
      preferredServingUnit: "household",
      addExerciseCaloriesToAllowance: false,
      quietHoursStart: "22:00",
      quietHoursEnd: "07:00",
      reminders: [
        { id: "rem_eat_open", type: "habit", label: "Time to eat — eating window open", enabled: true, timeLocal: "10:00" },
        { id: "rem_1", type: "meal", label: "Midday meal check-in", enabled: true, timeLocal: "13:30" },
        { id: "rem_2", type: "hydration", label: "Afternoon water reminder", enabled: true, timeLocal: "15:30" },
        { id: "rem_eat_close", type: "habit", label: "Time off eating — wrap up dinner", enabled: true, timeLocal: "20:00" },
        { id: "rem_3", type: "weight", label: "Weekly weigh-in", enabled: true, timeLocal: "07:30" },
        { id: "rem_4", type: "sleep", label: "Wind-down for sleep", enabled: false, timeLocal: "22:00" },
      ],
    },
    goals: [],
    customFoods: [],
    recipes: [],
    mealPlans: [],
    meals: [],
    waterLogs: [],
    weightLogs: [],
    measurements: [],
    workouts: [],
    fastingSessions: [],
    sleepLogs: [],
  };
}

interface AuthSessionInfo {
  isSupabaseReady: boolean;
  authLoading: boolean;
  userEmail: string | null;
  userId: string | null;
}

interface WellnessContextValue {
  state: AppDataState;
  hydrated: boolean;
  today: string;
  allFoods: FoodRecord[];
  recentFoods: FoodRecord[];
  calculatedTargets: DailyTargets;
  activeCalorieTarget: number;
  activeMacroTargets: { protein: number; carbs: number; fat: number; fibre: number };
  activeWaterTargetMl: number;
  auth: AuthSessionInfo;
  syncStatus: SyncStatus;
  pendingSyncCount: number;
  toastMessage: string | null;
  showToast: (message: string) => void;
  syncNow: () => Promise<void>;
  // Profile & Onboarding
  updateProfile: (patch: Partial<UserProfile>) => void;
  updatePreferences: (patch: Partial<UserPreferences>) => void;
  // Goals
  addGoal: (goal: Omit<WellnessGoal, "id">) => void;
  updateGoal: (id: string, patch: Partial<WellnessGoal>) => void;
  deleteGoal: (id: string) => void;
  // Foods, Recipes & Meals
  addCustomFood: (food: Omit<FoodRecord, "id" | "version" | "isCustom" | "reviewedAt">) => FoodRecord;
  deleteCustomFood: (id: string) => void;
  addRecipe: (recipe: Omit<RecipeRecord, "id" | "version" | "createdAt">) => RecipeRecord;
  deleteRecipe: (id: string) => void;
  addMealPlan: (plan: Omit<MealPlanEntry, "id">) => void;
  deleteMealPlan: (id: string) => void;
  copyMealPlanDay: (fromDate: string, toDate: string) => void;
  addMeal: (meal: Omit<MealEntry, "id">) => void;
  updateMeal: (id: string, patch: Partial<MealEntry>) => void;
  deleteMeal: (id: string) => void;
  duplicateMealToDate: (mealId: string, targetLocalDate: string) => void;
  // Water
  addWater: (amountMl: number, localDate?: string) => void;
  deleteWater: (id: string) => void;
  // Weight
  addWeight: (weightKg: number, localDate?: string, note?: string) => void;
  updateWeight: (id: string, patch: Partial<WeightLog>) => void;
  deleteWeight: (id: string) => void;
  // Body measurements
  addMeasurement: (entry: Omit<BodyMeasurementLog, "id">) => void;
  deleteMeasurement: (id: string) => void;
  // Workouts
  addWorkout: (entry: Omit<WorkoutLog, "id">) => void;
  deleteWorkout: (id: string) => void;
  // Fasting
  startFast: (preset: string, plannedHours: number) => void;
  endFast: (id: string, status: "completed" | "cancelled") => void;
  deleteFast: (id: string) => void;
  // Sleep
  addSleep: (entry: Omit<SleepLog, "id">) => void;
  deleteSleep: (id: string) => void;
  // Utility
  exportDataJson: () => string;
  exportMealsCsv: () => string;
  resetLocalData: () => void;
  signOut: () => Promise<void>;
}

const WellnessContext = createContext<WellnessContextValue | null>(null);

export function WellnessProvider({ children }: { children: React.ReactNode }) {
  const supabaseReady = isSupabaseConfigured();
  const [state, setState] = useState<AppDataState>(() => buildEmptyState());
  const [hydrated, setHydrated] = useState(false);
  const [storageKey, setStorageKey] = useState(`${STORAGE_KEY_PREFIX}_local`);
  const [auth, setAuth] = useState<AuthSessionInfo>({
    isSupabaseReady: supabaseReady,
    authLoading: supabaseReady,
    userEmail: null,
    userId: null,
  });
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("local");
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMessage(null), 2600);
  }, []);

  // Load local-only state when Supabase is NOT configured
  useEffect(() => {
    if (supabaseReady) return;
    let mounted = true;
    (async () => {
      try {
        const saved = await idbGet<AppDataState>(`${STORAGE_KEY_PREFIX}_local`);
        if (mounted && saved && saved.profile && Array.isArray(saved.meals)) {
          setState({
            ...saved,
            recipes: Array.isArray(saved.recipes) ? saved.recipes : [],
            mealPlans: Array.isArray(saved.mealPlans) ? saved.mealPlans : [],
          });
        }
      } catch {
        // Keep clean empty state
      } finally {
        if (mounted) setHydrated(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [supabaseReady]);

  // Persist state asynchronously to user-scoped IndexedDB key
  useEffect(() => {
    if (!hydrated) return;
    void idbSet(storageKey, state);
  }, [state, hydrated, storageKey]);

  const syncNow = useCallback(async () => {
    const supabase = createClient();
    if (!supabase || !auth.userId) {
      setSyncStatus("local");
      return;
    }
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      const pending = await queueList();
      setPendingSyncCount(pending.length);
      setSyncStatus(pending.length > 0 ? "offline_queued" : "local");
      return;
    }
    setSyncStatus("syncing");
    const res = await flushSyncQueue(supabase, auth.userId);
    setPendingSyncCount(res.remaining);
    if (res.hadError) {
      setSyncStatus("error");
    } else if (res.remaining > 0) {
      setSyncStatus("offline_queued");
    } else {
      setSyncStatus("synced");
    }
  }, [auth.userId]);

  const enqueueSync = useCallback(
    (kind: QueuedSyncOp["kind"], payload: unknown) => {
      if (!auth.userId) return;
      const op: QueuedSyncOp = {
        opId: newUuid(),
        createdAt: new Date().toISOString(),
        kind,
        payload,
      };
      void queuePush(op).then(async () => {
        const list = await queueList();
        setPendingSyncCount(list.length);
        await syncNow();
      });
    },
    [auth.userId, syncNow]
  );

  // Supabase auth listener + initial user-scoped cache & cloud pull + online auto-flush
  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;

    const handleSession = async (
      userId: string | null,
      email: string | null,
      metaName?: string
    ) => {
      if (!userId) {
        setAuth({ isSupabaseReady: true, authLoading: false, userEmail: null, userId: null });
        setState(buildEmptyState());
        setSyncStatus("local");
        setHydrated(true);
        return;
      }

      const userKey = `${STORAGE_KEY_PREFIX}_${userId}`;
      setStorageKey(userKey);
      setSyncStatus("syncing");

      const baseEmpty = buildEmptyState(
        userId,
        metaName || (email ? email.split("@")[0] : ""),
        email ?? undefined
      );
      const cached = await idbGet<AppDataState>(userKey);
      const startingState: AppDataState =
        cached && cached.profile
          ? {
              ...cached,
              recipes: Array.isArray(cached.recipes) ? cached.recipes : [],
              mealPlans: Array.isArray(cached.mealPlans) ? cached.mealPlans : [],
            }
          : baseEmpty;

      await flushSyncQueue(supabase, userId);
      const remotePatch = await pullRemoteState(supabase, userId, startingState);
      const merged: AppDataState = remotePatch ? { ...startingState, ...remotePatch } : startingState;

      setState(merged);
      setAuth({ isSupabaseReady: true, authLoading: false, userEmail: email, userId });
      const remaining = (await queueList()).length;
      setPendingSyncCount(remaining);
      setSyncStatus(remaining > 0 ? "offline_queued" : "synced");
      setHydrated(true);
    };

    supabase.auth.getUser().then(({ data }) => {
      const u = data.user;
      const metaName =
        typeof u?.user_metadata?.name === "string" ? u.user_metadata.name : undefined;
      void handleSession(u?.id ?? null, u?.email ?? null, metaName);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user;
      const metaName =
        typeof u?.user_metadata?.name === "string" ? u.user_metadata.name : undefined;
      void handleSession(u?.id ?? null, u?.email ?? null, metaName);
    });

    const onOnline = () => {
      void syncNow();
    };
    window.addEventListener("online", onOnline);

    return () => {
      subscription.unsubscribe();
      window.removeEventListener("online", onOnline);
    };
  }, [syncNow]);

  const today = useMemo(
    () => getLocalDateString(new Date(), state.profile.timezone),
    [state.profile.timezone]
  );

  const allFoods = useMemo(
    () => [...state.customFoods, ...CURATED_FOODS],
    [state.customFoods]
  );

  // Frequently & recently logged foods for fast 1-tap logging
  const recentFoods = useMemo(() => {
    const freq = new Map<string, number>();
    for (const meal of state.meals) {
      for (const item of meal.items) {
        if (item.foodId) {
          freq.set(item.foodId, (freq.get(item.foodId) ?? 0) + 1);
        }
      }
    }
    return [...freq.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([id]) => allFoods.find((f) => f.id === id))
      .filter((f): f is FoodRecord => Boolean(f));
  }, [state.meals, allFoods]);

  const calculatedTargets = useMemo(
    () =>
      calculateDailyTargets({
        weightKg: state.profile.currentWeightKg,
        heightCm: state.profile.heightCm,
        dateOfBirth: state.profile.dateOfBirth,
        biologicalSex: state.profile.biologicalSex,
        activityLevel: state.profile.activityLevel,
        primaryGoal: state.profile.primaryGoal,
        safetyFlags: state.profile.safetyFlags,
      }),
    [state.profile]
  );

  const activeNutritionGoal = useMemo(
    () => state.goals.find((g) => g.goalType === "nutrition" && g.status === "active") ?? null,
    [state.goals]
  );
  const activeHydrationGoal = useMemo(
    () => state.goals.find((g) => g.goalType === "hydration" && g.status === "active") ?? null,
    [state.goals]
  );

  const activeCalorieTarget = activeNutritionGoal?.dailyCalorieTarget ?? calculatedTargets.calorieTarget;
  const activeMacroTargets = useMemo(
    () => ({
      protein: activeNutritionGoal?.proteinTargetG ?? calculatedTargets.proteinG,
      carbs: activeNutritionGoal?.carbsTargetG ?? calculatedTargets.carbsG,
      fat: activeNutritionGoal?.fatTargetG ?? calculatedTargets.fatG,
      fibre: activeNutritionGoal?.fibreTargetG ?? calculatedTargets.fibreG,
    }),
    [activeNutritionGoal, calculatedTargets]
  );
  const activeWaterTargetMl = activeHydrationGoal?.dailyWaterTargetMl ?? calculatedTargets.waterMl;

  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      setState((prev) => {
        const nextProfile = { ...prev.profile, ...patch };
        enqueueSync("upsert_profile", nextProfile);
        return { ...prev, profile: nextProfile };
      });
    },
    [enqueueSync]
  );

  const updatePreferences = useCallback((patch: Partial<UserPreferences>) => {
    setState((prev) => ({ ...prev, preferences: { ...prev.preferences, ...patch } }));
  }, []);

  const addGoal = useCallback(
    (goal: Omit<WellnessGoal, "id">) => {
      const created: WellnessGoal = { ...goal, id: newUuid() };
      setState((prev) => ({ ...prev, goals: [created, ...prev.goals] }));
      enqueueSync("upsert_goal", created);
      showToast("Goal saved");
    },
    [enqueueSync, showToast]
  );

  const updateGoal = useCallback(
    (id: string, patch: Partial<WellnessGoal>) => {
      setState((prev) => {
        const updatedList = prev.goals.map((g) => {
          if (g.id !== id) return g;
          const next = { ...g, ...patch };
          enqueueSync("upsert_goal", next);
          return next;
        });
        return { ...prev, goals: updatedList };
      });
    },
    [enqueueSync]
  );

  const deleteGoal = useCallback(
    (id: string) => {
      setState((prev) => ({ ...prev, goals: prev.goals.filter((g) => g.id !== id) }));
      enqueueSync("delete_goal", { id });
    },
    [enqueueSync]
  );

  const addCustomFood = useCallback(
    (food: Omit<FoodRecord, "id" | "version" | "isCustom" | "reviewedAt">): FoodRecord => {
      const created: FoodRecord = {
        ...food,
        id: newUuid(),
        version: 1,
        isCustom: true,
        reviewedAt: getLocalDateString(),
      };
      setState((prev) => ({ ...prev, customFoods: [created, ...prev.customFoods] }));
      showToast(`Added "${created.name}" to your foods`);
      return created;
    },
    [showToast]
  );

  const deleteCustomFood = useCallback((id: string) => {
    setState((prev) => ({ ...prev, customFoods: prev.customFoods.filter((f) => f.id !== id) }));
  }, []);

  const addRecipe = useCallback(
    (recipe: Omit<RecipeRecord, "id" | "version" | "createdAt">): RecipeRecord => {
      const created: RecipeRecord = {
        ...recipe,
        id: newUuid(),
        version: 1,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, recipes: [created, ...prev.recipes] }));
      showToast(`Recipe "${created.name}" saved`);
      return created;
    },
    [showToast]
  );

  const deleteRecipe = useCallback((id: string) => {
    setState((prev) => ({ ...prev, recipes: prev.recipes.filter((r) => r.id !== id) }));
  }, []);

  const addMealPlan = useCallback(
    (plan: Omit<MealPlanEntry, "id">) => {
      const created: MealPlanEntry = { ...plan, id: newUuid() };
      setState((prev) => ({ ...prev, mealPlans: [created, ...prev.mealPlans] }));
      showToast(`Added "${created.foodName}" to meal plan`);
    },
    [showToast]
  );

  const deleteMealPlan = useCallback((id: string) => {
    setState((prev) => ({ ...prev, mealPlans: prev.mealPlans.filter((p) => p.id !== id) }));
  }, []);

  const copyMealPlanDay = useCallback(
    (fromDate: string, toDate: string) => {
      setState((prev) => {
        const source = prev.mealPlans.filter((p) => p.planDate === fromDate);
        if (source.length === 0) return prev;
        const copies = source.map((p) => ({ ...p, id: newUuid(), planDate: toDate }));
        return { ...prev, mealPlans: [...copies, ...prev.mealPlans] };
      });
      showToast(`Copied meal plan to ${toDate}`);
    },
    [showToast]
  );

  const addMeal = useCallback(
    (meal: Omit<MealEntry, "id">) => {
      const created: MealEntry = {
        ...meal,
        id: newUuid(),
        items: meal.items.map((it) => ({ ...it, id: newUuid() })),
      };
      setState((prev) => ({ ...prev, meals: [created, ...prev.meals] }));
      enqueueSync("upsert_meal", created);
      showToast(`Logged ${created.name}`);
    },
    [enqueueSync, showToast]
  );

  const updateMeal = useCallback(
    (id: string, patch: Partial<MealEntry>) => {
      setState((prev) => ({
        ...prev,
        meals: prev.meals.map((m) => {
          if (m.id !== id) return m;
          const next = { ...m, ...patch };
          enqueueSync("upsert_meal", next);
          return next;
        }),
      }));
      showToast("Meal updated");
    },
    [enqueueSync, showToast]
  );

  const deleteMeal = useCallback(
    (id: string) => {
      setState((prev) => ({ ...prev, meals: prev.meals.filter((m) => m.id !== id) }));
      enqueueSync("delete_meal", { id });
      showToast("Meal removed");
    },
    [enqueueSync, showToast]
  );

  const duplicateMealToDate = useCallback(
    (mealId: string, targetLocalDate: string) => {
      setState((prev) => {
        const existing = prev.meals.find((m) => m.id === mealId);
        if (!existing) return prev;
        const copy: MealEntry = {
          ...existing,
          id: newUuid(),
          localDate: targetLocalDate,
          loggedAt: new Date().toISOString(),
          items: existing.items.map((item) => ({ ...item, id: newUuid() })),
        };
        enqueueSync("upsert_meal", copy);
        return { ...prev, meals: [copy, ...prev.meals] };
      });
      showToast("Meal duplicated to today");
    },
    [enqueueSync, showToast]
  );

  const addWater = useCallback(
    (amountMl: number, localDate?: string) => {
      const entry: WaterLog = {
        id: newUuid(),
        amountMl,
        loggedAt: new Date().toISOString(),
        localDate: localDate ?? today,
      };
      setState((prev) => ({ ...prev, waterLogs: [entry, ...prev.waterLogs] }));
      enqueueSync("upsert_water", entry);
      showToast(`+${amountMl} ml water logged`);
    },
    [today, enqueueSync, showToast]
  );

  const deleteWater = useCallback(
    (id: string) => {
      setState((prev) => ({ ...prev, waterLogs: prev.waterLogs.filter((w) => w.id !== id) }));
      enqueueSync("delete_water", { id });
    },
    [enqueueSync]
  );

  const addWeight = useCallback(
    (weightKg: number, localDate?: string, note?: string) => {
      const entry: WeightLog = {
        id: newUuid(),
        weightKg,
        loggedAt: new Date().toISOString(),
        localDate: localDate ?? today,
        note: note?.trim() || undefined,
      };
      setState((prev) => ({
        ...prev,
        profile: { ...prev.profile, currentWeightKg: weightKg },
        weightLogs: [entry, ...prev.weightLogs],
      }));
      enqueueSync("upsert_weight", entry);
      showToast(`Weight check-in saved (${weightKg.toFixed(1)} kg)`);
    },
    [today, enqueueSync, showToast]
  );

  const updateWeight = useCallback(
    (id: string, patch: Partial<WeightLog>) => {
      setState((prev) => ({
        ...prev,
        weightLogs: prev.weightLogs.map((w) => {
          if (w.id !== id) return w;
          const next = { ...w, ...patch };
          enqueueSync("upsert_weight", next);
          return next;
        }),
      }));
    },
    [enqueueSync]
  );

  const deleteWeight = useCallback(
    (id: string) => {
      setState((prev) => ({ ...prev, weightLogs: prev.weightLogs.filter((w) => w.id !== id) }));
      enqueueSync("delete_weight", { id });
    },
    [enqueueSync]
  );

  const addMeasurement = useCallback(
    (entry: Omit<BodyMeasurementLog, "id">) => {
      const created: BodyMeasurementLog = { ...entry, id: newUuid() };
      setState((prev) => ({ ...prev, measurements: [created, ...prev.measurements] }));
      enqueueSync("upsert_measurement", created);
      showToast("Body measurements saved");
    },
    [enqueueSync, showToast]
  );

  const deleteMeasurement = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        measurements: prev.measurements.filter((m) => m.id !== id),
      }));
      enqueueSync("delete_measurement", { id });
    },
    [enqueueSync]
  );

  const addWorkout = useCallback(
    (entry: Omit<WorkoutLog, "id">) => {
      const created: WorkoutLog = { ...entry, id: newUuid() };
      setState((prev) => ({ ...prev, workouts: [created, ...prev.workouts] }));
      enqueueSync("upsert_workout", created);
      showToast(`Workout "${created.name}" logged`);
    },
    [enqueueSync, showToast]
  );

  const deleteWorkout = useCallback(
    (id: string) => {
      setState((prev) => ({ ...prev, workouts: prev.workouts.filter((w) => w.id !== id) }));
      enqueueSync("delete_workout", { id });
    },
    [enqueueSync]
  );

  const startFast = useCallback(
    (preset: string, plannedHours: number) => {
      const session: FastingSession = {
        id: newUuid(),
        preset,
        plannedHours,
        startedAt: new Date().toISOString(),
        status: "active",
      };
      setState((prev) => ({
        ...prev,
        fastingSessions: [
          session,
          ...prev.fastingSessions.map((f) =>
            f.status === "active"
              ? { ...f, status: "cancelled" as const, endedAt: new Date().toISOString() }
              : f
          ),
        ],
      }));
      enqueueSync("upsert_fast", session);
      showToast(`Started ${preset} fasting window`);
    },
    [enqueueSync, showToast]
  );

  const endFast = useCallback(
    (id: string, status: "completed" | "cancelled") => {
      setState((prev) => ({
        ...prev,
        fastingSessions: prev.fastingSessions.map((f) => {
          if (f.id !== id) return f;
          const next = { ...f, status, endedAt: new Date().toISOString() };
          enqueueSync("upsert_fast", next);
          return next;
        }),
      }));
      showToast(status === "completed" ? "Fasting session completed" : "Fasting session stopped");
    },
    [enqueueSync, showToast]
  );

  const deleteFast = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        fastingSessions: prev.fastingSessions.filter((f) => f.id !== id),
      }));
      enqueueSync("delete_fast", { id });
    },
    [enqueueSync]
  );

  const addSleep = useCallback(
    (entry: Omit<SleepLog, "id">) => {
      const created: SleepLog = { ...entry, id: newUuid() };
      setState((prev) => ({ ...prev, sleepLogs: [created, ...prev.sleepLogs] }));
      enqueueSync("upsert_sleep", created);
      showToast("Sleep log saved");
    },
    [enqueueSync, showToast]
  );

  const deleteSleep = useCallback(
    (id: string) => {
      setState((prev) => ({ ...prev, sleepLogs: prev.sleepLogs.filter((s) => s.id !== id) }));
      enqueueSync("delete_sleep", { id });
    },
    [enqueueSync]
  );

  const exportDataJson = useCallback(() => JSON.stringify(state, null, 2), [state]);

  const exportMealsCsv = useCallback(() => {
    const header =
      "Date,Meal Type,Meal Name,Food Item,Quantity,Serving,Grams,Calories,Protein(g),Carbs(g),Fat(g),Fibre(g),Verification";
    const rows = state.meals.flatMap((m) =>
      m.items.map((i) =>
        [
          m.localDate,
          m.mealType,
          `"${m.name.replace(/"/g, '""')}"`,
          `"${i.foodName.replace(/"/g, '""')}"`,
          i.quantity,
          `"${i.servingLabel.replace(/"/g, '""')}"`,
          i.gramsEquivalent,
          i.nutrients.calories,
          i.nutrients.protein,
          i.nutrients.carbs,
          i.nutrients.fat,
          i.nutrients.fibre,
          i.verificationStatus,
        ].join(",")
      )
    );
    return [header, ...rows].join("\n");
  }, [state.meals]);

  const resetLocalData = useCallback(() => {
    const fresh = buildEmptyState(auth.userId ?? "local-user", state.profile.displayName, state.profile.email);
    setState(fresh);
    void idbSet(storageKey, fresh);
    showToast("Local data cleared");
  }, [auth.userId, state.profile.displayName, state.profile.email, storageKey, showToast]);

  const signOut = useCallback(async () => {
    const supabase = createClient();
    if (supabase) await supabase.auth.signOut();
    setAuth((prev) => ({ ...prev, authLoading: false, userEmail: null, userId: null }));
    setState(buildEmptyState());
    setSyncStatus("local");
    showToast("Signed out");
  }, [showToast]);

  const value = useMemo<WellnessContextValue>(
    () => ({
      state,
      hydrated,
      today,
      allFoods,
      recentFoods,
      calculatedTargets,
      activeCalorieTarget,
      activeMacroTargets,
      activeWaterTargetMl,
      auth,
      syncStatus,
      pendingSyncCount,
      toastMessage,
      showToast,
      syncNow,
      updateProfile,
      updatePreferences,
      addGoal,
      updateGoal,
      deleteGoal,
      addCustomFood,
      deleteCustomFood,
      addRecipe,
      deleteRecipe,
      addMealPlan,
      deleteMealPlan,
      copyMealPlanDay,
      addMeal,
      updateMeal,
      deleteMeal,
      duplicateMealToDate,
      addWater,
      deleteWater,
      addWeight,
      updateWeight,
      deleteWeight,
      addMeasurement,
      deleteMeasurement,
      addWorkout,
      deleteWorkout,
      startFast,
      endFast,
      deleteFast,
      addSleep,
      deleteSleep,
      exportDataJson,
      exportMealsCsv,
      resetLocalData,
      signOut,
    }),
    [
      state,
      hydrated,
      today,
      allFoods,
      recentFoods,
      calculatedTargets,
      activeCalorieTarget,
      activeMacroTargets,
      activeWaterTargetMl,
      auth,
      syncStatus,
      pendingSyncCount,
      toastMessage,
      showToast,
      syncNow,
      updateProfile,
      updatePreferences,
      addGoal,
      updateGoal,
      deleteGoal,
      addCustomFood,
      deleteCustomFood,
      addRecipe,
      deleteRecipe,
      addMealPlan,
      deleteMealPlan,
      copyMealPlanDay,
      addMeal,
      updateMeal,
      deleteMeal,
      duplicateMealToDate,
      addWater,
      deleteWater,
      addWeight,
      updateWeight,
      deleteWeight,
      addMeasurement,
      deleteMeasurement,
      addWorkout,
      deleteWorkout,
      startFast,
      endFast,
      deleteFast,
      addSleep,
      deleteSleep,
      exportDataJson,
      exportMealsCsv,
      resetLocalData,
      signOut,
    ]
  );

  return <WellnessContext.Provider value={value}>{children}</WellnessContext.Provider>;
}

export function useWellness() {
  const ctx = useContext(WellnessContext);
  if (!ctx) throw new Error("useWellness must be used inside WellnessProvider");
  return ctx;
}
