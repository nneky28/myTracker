import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  AppDataState,
  BodyMeasurementLog,
  FastingSession,
  MealEntry,
  SleepLog,
  UserProfile,
  WaterLog,
  WeightLog,
  WellnessGoal,
  WorkoutLog,
} from "@/types/wellness";
import { getLocalDateString } from "@/lib/nutrition-engine";
import { queueList, queueRemove, type QueuedSyncOp } from "@/lib/idb";

export type SyncStatus = "local" | "syncing" | "synced" | "offline_queued" | "error";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(val: string): boolean {
  return UUID_RE.test(val);
}

export function newUuid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  // RFC4122 v4 fallback
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

async function applyOperation(
  supabase: SupabaseClient,
  userId: string,
  op: QueuedSyncOp
): Promise<boolean> {
  switch (op.kind) {
    case "upsert_profile": {
      const p = op.payload as UserProfile;
      const { error } = await supabase.from("profiles").upsert({
        id: userId,
        display_name: p.displayName,
        height_cm: p.heightCm,
        date_of_birth: p.dateOfBirth || null,
        timezone: p.timezone,
        biological_sex: p.biologicalSex,
        activity_level: p.activityLevel,
        primary_goal: p.primaryGoal,
        secondary_goals: p.secondaryGoals,
        diet_type: p.dietType,
        allergies: p.allergies,
        foods_to_avoid: p.foodsToAvoid,
        meal_frequency: p.mealFrequency,
        unit_system: p.unitSystem,
        safety_flags: p.safetyFlags,
        onboarding_completed: p.onboardingCompleted,
        onboarding_step: p.onboardingStep,
        updated_at: new Date().toISOString(),
      });
      return !error;
    }

    case "upsert_meal": {
      const m = op.payload as MealEntry;
      if (!isUuid(m.id)) return true; // Skip legacy seed IDs
      const { error: mealErr } = await supabase.from("meals").upsert({
        id: m.id,
        user_id: userId,
        meal_type: m.mealType,
        name: m.name,
        logged_at: m.loggedAt,
        notes: m.notes ?? null,
      });
      if (mealErr) return false;

      // Replace items cleanly for this meal
      await supabase.from("meal_items").delete().eq("meal_id", m.id);
      if (m.items.length > 0) {
        const { error: itemsErr } = await supabase.from("meal_items").insert(
          m.items.map((item) => ({
            id: isUuid(item.id) ? item.id : newUuid(),
            meal_id: m.id,
            food_name: item.foodName,
            quantity: item.quantity,
            serving_unit: item.servingUnit,
            grams_equivalent: item.gramsEquivalent,
            calories_kcal: item.nutrients.calories,
            protein_g: item.nutrients.protein,
            carbs_g: item.nutrients.carbs,
            fat_g: item.nutrients.fat,
            fibre_g: item.nutrients.fibre,
            verification_status: item.verificationStatus,
          }))
        );
        if (itemsErr) return false;
      }
      return true;
    }

    case "delete_meal": {
      const { id } = op.payload as { id: string };
      if (!isUuid(id)) return true;
      const { error } = await supabase.from("meals").delete().eq("id", id).eq("user_id", userId);
      return !error;
    }

    case "upsert_water": {
      const w = op.payload as WaterLog;
      if (!isUuid(w.id)) return true;
      const { error } = await supabase.from("water_logs").upsert({
        id: w.id,
        user_id: userId,
        amount_ml: w.amountMl,
        logged_at: w.loggedAt,
      });
      return !error;
    }

    case "delete_water": {
      const { id } = op.payload as { id: string };
      if (!isUuid(id)) return true;
      const { error } = await supabase
        .from("water_logs")
        .delete()
        .eq("id", id)
        .eq("user_id", userId);
      return !error;
    }

    case "upsert_weight": {
      const w = op.payload as WeightLog;
      if (!isUuid(w.id)) return true;
      const { error } = await supabase.from("weight_logs").upsert({
        id: w.id,
        user_id: userId,
        weight_kg: w.weightKg,
        logged_at: w.loggedAt,
        note: w.note ?? null,
      });
      return !error;
    }

    case "delete_weight": {
      const { id } = op.payload as { id: string };
      if (!isUuid(id)) return true;
      const { error } = await supabase
        .from("weight_logs")
        .delete()
        .eq("id", id)
        .eq("user_id", userId);
      return !error;
    }

    case "upsert_measurement": {
      const m = op.payload as BodyMeasurementLog;
      if (!isUuid(m.id)) return true;
      const { error } = await supabase.from("body_measurements").upsert({
        id: m.id,
        user_id: userId,
        logged_at: m.loggedAt,
        waist_cm: m.waistCm ?? null,
        hips_cm: m.hipsCm ?? null,
        chest_cm: m.chestCm ?? null,
        thigh_cm: m.thighCm ?? null,
        upper_arm_cm: m.upperArmCm ?? null,
        neck_cm: m.neckCm ?? null,
        body_fat_pct: m.bodyFatPct ?? null,
        note: m.note ?? null,
      });
      return !error;
    }

    case "delete_measurement": {
      const { id } = op.payload as { id: string };
      if (!isUuid(id)) return true;
      const { error } = await supabase
        .from("body_measurements")
        .delete()
        .eq("id", id)
        .eq("user_id", userId);
      return !error;
    }

    case "upsert_workout": {
      const w = op.payload as WorkoutLog;
      if (!isUuid(w.id)) return true;
      const { error } = await supabase.from("workouts").upsert({
        id: w.id,
        user_id: userId,
        category: w.category,
        name: w.name,
        logged_at: w.loggedAt,
        duration_minutes: w.durationMinutes,
        intensity: w.intensity,
        estimated_calories_kcal: w.estimatedCaloriesKcal,
        distance_km: w.distanceKm ?? null,
        steps: w.steps ?? null,
        notes: w.notes ?? null,
      });
      return !error;
    }

    case "delete_workout": {
      const { id } = op.payload as { id: string };
      if (!isUuid(id)) return true;
      const { error } = await supabase
        .from("workouts")
        .delete()
        .eq("id", id)
        .eq("user_id", userId);
      return !error;
    }

    case "upsert_fast": {
      const f = op.payload as FastingSession;
      if (!isUuid(f.id)) return true;
      const { error } = await supabase.from("fasting_sessions").upsert({
        id: f.id,
        user_id: userId,
        preset: f.preset,
        planned_hours: f.plannedHours,
        started_at: f.startedAt,
        ended_at: f.endedAt ?? null,
        status: f.status,
        note: f.note ?? null,
      });
      return !error;
    }

    case "delete_fast": {
      const { id } = op.payload as { id: string };
      if (!isUuid(id)) return true;
      const { error } = await supabase
        .from("fasting_sessions")
        .delete()
        .eq("id", id)
        .eq("user_id", userId);
      return !error;
    }

    case "upsert_sleep": {
      const s = op.payload as SleepLog;
      if (!isUuid(s.id)) return true;
      const { error } = await supabase.from("sleep_logs").upsert({
        id: s.id,
        user_id: userId,
        bedtime: s.bedtime,
        wake_time: s.wakeTime,
        duration_minutes: s.durationMinutes,
        quality: s.quality,
        note: s.note ?? null,
      });
      return !error;
    }

    case "delete_sleep": {
      const { id } = op.payload as { id: string };
      if (!isUuid(id)) return true;
      const { error } = await supabase
        .from("sleep_logs")
        .delete()
        .eq("id", id)
        .eq("user_id", userId);
      return !error;
    }

    case "upsert_goal": {
      const g = op.payload as WellnessGoal;
      if (!isUuid(g.id)) return true;
      const { error } = await supabase.from("user_goals").upsert({
        id: g.id,
        user_id: userId,
        goal_type: g.goalType,
        title: g.title,
        status: g.status,
        effective_from: g.effectiveFrom,
        effective_to: g.effectiveTo ?? null,
        daily_calorie_target: g.dailyCalorieTarget ?? null,
        protein_target_g: g.proteinTargetG ?? null,
        carbs_target_g: g.carbsTargetG ?? null,
        fat_target_g: g.fatTargetG ?? null,
        fibre_target_g: g.fibreTargetG ?? null,
        daily_water_target_ml: g.dailyWaterTargetMl ?? null,
        target_weight_kg: g.targetWeightKg ?? null,
        weekly_workout_target: g.weeklyWorkoutTarget ?? null,
        sleep_target_hours: g.sleepTargetHours ?? null,
        note: g.note ?? null,
      });
      return !error;
    }

    case "delete_goal": {
      const { id } = op.payload as { id: string };
      if (!isUuid(id)) return true;
      const { error } = await supabase
        .from("user_goals")
        .delete()
        .eq("id", id)
        .eq("user_id", userId);
      return !error;
    }
  }
}

export async function flushSyncQueue(
  supabase: SupabaseClient,
  userId: string
): Promise<{ remaining: number; hadError: boolean }> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    const items = await queueList();
    return { remaining: items.length, hadError: false };
  }

  const ops = await queueList();
  let hadError = false;
  let remaining = ops.length;

  for (const op of ops) {
    try {
      const ok = await applyOperation(supabase, userId, op);
      if (ok) {
        await queueRemove(op.opId);
        remaining -= 1;
      } else {
        hadError = true;
        break;
      }
    } catch {
      hadError = true;
      break;
    }
  }

  return { remaining, hadError };
}

export async function pullRemoteState(
  supabase: SupabaseClient,
  userId: string,
  fallback: AppDataState
): Promise<Partial<AppDataState> | null> {
  try {
    const [
      profileRes,
      mealsRes,
      waterRes,
      weightRes,
      measRes,
      workoutsRes,
      fastRes,
      sleepRes,
      goalsRes,
    ] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
      supabase.from("meals").select("*, meal_items(*)").eq("user_id", userId).order("logged_at", { ascending: false }).limit(200),
      supabase.from("water_logs").select("*").eq("user_id", userId).order("logged_at", { ascending: false }).limit(200),
      supabase.from("weight_logs").select("*").eq("user_id", userId).order("logged_at", { ascending: false }).limit(200),
      supabase.from("body_measurements").select("*").eq("user_id", userId).order("logged_at", { ascending: false }).limit(100),
      supabase.from("workouts").select("*").eq("user_id", userId).order("logged_at", { ascending: false }).limit(100),
      supabase.from("fasting_sessions").select("*").eq("user_id", userId).order("started_at", { ascending: false }).limit(50),
      supabase.from("sleep_logs").select("*").eq("user_id", userId).order("wake_time", { ascending: false }).limit(100),
      supabase.from("user_goals").select("*").eq("user_id", userId).order("effective_from", { ascending: false }),
    ]);

    const tz = profileRes.data?.timezone || fallback.profile.timezone || "Africa/Lagos";
    const patch: Partial<AppDataState> = {};

    if (profileRes.data) {
      const pr = profileRes.data;
      patch.profile = {
        ...fallback.profile,
        id: userId,
        displayName: pr.display_name || fallback.profile.displayName,
        heightCm: Number(pr.height_cm) || fallback.profile.heightCm,
        dateOfBirth: pr.date_of_birth || fallback.profile.dateOfBirth,
        timezone: tz,
        biologicalSex: pr.biological_sex || fallback.profile.biologicalSex,
        activityLevel: pr.activity_level || fallback.profile.activityLevel,
        primaryGoal: pr.primary_goal || fallback.profile.primaryGoal,
        secondaryGoals: pr.secondary_goals || [],
        dietType: pr.diet_type || fallback.profile.dietType,
        allergies: pr.allergies || [],
        foodsToAvoid: pr.foods_to_avoid || [],
        mealFrequency: pr.meal_frequency || fallback.profile.mealFrequency,
        unitSystem: pr.unit_system || fallback.profile.unitSystem,
        safetyFlags: pr.safety_flags || [],
        onboardingCompleted: Boolean(pr.onboarding_completed),
        onboardingStep: pr.onboarding_step || 1,
      };
    }

    if (mealsRes.data) {
      patch.meals = mealsRes.data.map((m) => ({
        id: m.id,
        mealType: m.meal_type,
        name: m.name,
        loggedAt: m.logged_at,
        localDate: getLocalDateString(m.logged_at, tz),
        notes: m.notes ?? undefined,
        items: (m.meal_items ?? []).map((it: Record<string, unknown>) => ({
          id: String(it.id),
          foodVersion: Number(it.food_version ?? 1),
          foodName: String(it.food_name),
          quantity: Number(it.quantity),
          servingLabel: String(it.serving_unit),
          servingUnit: String(it.serving_unit),
          gramsEquivalent: Number(it.grams_equivalent ?? 100),
          verificationStatus:
            (it.verification_status as MealEntry["items"][0]["verificationStatus"]) ??
            "recipe_estimate",
          nutrients: {
            calories: Number(it.calories_kcal),
            protein: Number(it.protein_g),
            carbs: Number(it.carbs_g),
            fat: Number(it.fat_g),
            fibre: Number(it.fibre_g),
          },
        })),
      }));
    }

    if (waterRes.data) {
      patch.waterLogs = waterRes.data.map((w) => ({
        id: w.id,
        amountMl: Number(w.amount_ml),
        loggedAt: w.logged_at,
        localDate: getLocalDateString(w.logged_at, tz),
      }));
    }

    if (weightRes.data) {
      patch.weightLogs = weightRes.data.map((w) => ({
        id: w.id,
        weightKg: Number(w.weight_kg),
        loggedAt: w.logged_at,
        localDate: getLocalDateString(w.logged_at, tz),
        note: w.note ?? undefined,
      }));
    }

    if (measRes.data) {
      patch.measurements = measRes.data.map((m) => ({
        id: m.id,
        loggedAt: m.logged_at,
        localDate: getLocalDateString(m.logged_at, tz),
        waistCm: m.waist_cm ? Number(m.waist_cm) : undefined,
        hipsCm: m.hips_cm ? Number(m.hips_cm) : undefined,
        chestCm: m.chest_cm ? Number(m.chest_cm) : undefined,
        thighCm: m.thigh_cm ? Number(m.thigh_cm) : undefined,
        upperArmCm: m.upper_arm_cm ? Number(m.upper_arm_cm) : undefined,
        neckCm: m.neck_cm ? Number(m.neck_cm) : undefined,
        bodyFatPct: m.body_fat_pct ? Number(m.body_fat_pct) : undefined,
        note: m.note ?? undefined,
      }));
    }

    if (workoutsRes.data) {
      patch.workouts = workoutsRes.data.map((w) => ({
        id: w.id,
        category: w.category,
        name: w.name,
        loggedAt: w.logged_at,
        localDate: getLocalDateString(w.logged_at, tz),
        durationMinutes: Number(w.duration_minutes),
        intensity: w.intensity,
        estimatedCaloriesKcal: Number(w.estimated_calories_kcal ?? 0),
        distanceKm: w.distance_km ? Number(w.distance_km) : undefined,
        steps: w.steps ? Number(w.steps) : undefined,
        exercises: [],
        notes: w.notes ?? undefined,
      }));
    }

    if (fastRes.data) {
      patch.fastingSessions = fastRes.data.map((f) => ({
        id: f.id,
        preset: f.preset,
        plannedHours: Number(f.planned_hours),
        startedAt: f.started_at,
        endedAt: f.ended_at ?? undefined,
        status: f.status,
        note: f.note ?? undefined,
      }));
    }

    if (sleepRes.data) {
      patch.sleepLogs = sleepRes.data.map((s) => ({
        id: s.id,
        bedtime: s.bedtime,
        wakeTime: s.wake_time,
        localDate: getLocalDateString(s.wake_time, tz),
        durationMinutes: Number(s.duration_minutes),
        quality: s.quality as SleepLog["quality"],
        note: s.note ?? undefined,
      }));
    }

    if (goalsRes.data) {
      patch.goals = goalsRes.data.map((g) => ({
        id: g.id,
        goalType: g.goal_type,
        title: g.title,
        status: g.status,
        effectiveFrom: g.effective_from,
        effectiveTo: g.effective_to ?? undefined,
        dailyCalorieTarget: g.daily_calorie_target ?? undefined,
        proteinTargetG: g.protein_target_g ?? undefined,
        carbsTargetG: g.carbs_target_g ?? undefined,
        fatTargetG: g.fat_target_g ?? undefined,
        fibreTargetG: g.fibre_target_g ?? undefined,
        dailyWaterTargetMl: g.daily_water_target_ml ?? undefined,
        targetWeightKg: g.target_weight_kg ? Number(g.target_weight_kg) : undefined,
        weeklyWorkoutTarget: g.weekly_workout_target ?? undefined,
        sleepTargetHours: g.sleep_target_hours ? Number(g.sleep_target_hours) : undefined,
        note: g.note ?? undefined,
      }));
    }

    // Keep currentWeightKg & startingWeightKg aligned with the user's real weight logs
    if (patch.profile && patch.weightLogs && patch.weightLogs.length > 0) {
      patch.profile.currentWeightKg = patch.weightLogs[0].weightKg;
      patch.profile.startingWeightKg = patch.weightLogs[patch.weightLogs.length - 1].weightKg;
    }
    if (patch.profile && patch.goals) {
      const bodyGoal = patch.goals.find((g) => g.goalType === "body" && g.status === "active");
      if (bodyGoal?.targetWeightKg) {
        patch.profile.targetWeightKg = bodyGoal.targetWeightKg;
      }
    }

    return patch;
  } catch {
    return null;
  }
}
