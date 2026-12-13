import type {
  ActivityLevel,
  BiologicalSex,
  DailyTargets,
  FoodRecord,
  FoodServing,
  MealEntry,
  Nutrients,
  PrimaryGoal,
  SafetyFlag,
  WeightLog,
} from "../types/wellness.ts";

export const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  lightly_active: 1.375,
  moderately_active: 1.55,
  very_active: 1.725,
  extremely_active: 1.9,
};

export const ACTIVITY_LABELS: Record<ActivityLevel, { label: string; description: string }> = {
  sedentary: {
    label: "Sedentary",
    description: "Mostly seated work with minimal structured exercise",
  },
  lightly_active: {
    label: "Lightly active",
    description: "Light daily movement or 1–3 gentle workouts per week",
  },
  moderately_active: {
    label: "Moderately active",
    description: "Regular movement or 3–5 moderate workouts per week",
  },
  very_active: {
    label: "Very active",
    description: "Active lifestyle or 6–7 structured training sessions per week",
  },
  extremely_active: {
    label: "Extremely active",
    description: "Physically demanding job plus daily intense training",
  },
};

export function calculateAgeYears(dateOfBirth: string, referenceDate = new Date()): number {
  const dob = new Date(`${dateOfBirth}T00:00:00`);
  if (Number.isNaN(dob.getTime())) return 30;
  let age = referenceDate.getFullYear() - dob.getFullYear();
  const monthDiff = referenceDate.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && referenceDate.getDate() < dob.getDate())) {
    age -= 1;
  }
  return Math.max(18, Math.min(110, age));
}

/**
 * Mifflin-St Jeor equation (Section 3.2 & 4.1 of PRD):
 * Women: 10 * weight(kg) + 6.25 * height(cm) - 5 * age - 161
 * Men:   10 * weight(kg) + 6.25 * height(cm) - 5 * age + 5
 */
export function calculateBmr(params: {
  weightKg: number;
  heightCm: number;
  ageYears: number;
  biologicalSex: BiologicalSex;
}): number {
  const base = 10 * params.weightKg + 6.25 * params.heightCm - 5 * params.ageYears;
  const raw = params.biologicalSex === "female" ? base - 161 : base + 5;
  return Math.round(Math.max(800, raw));
}

export function calculateMaintenanceCalories(bmr: number, activityLevel: ActivityLevel): number {
  return Math.round(bmr * ACTIVITY_MULTIPLIERS[activityLevel]);
}

/**
 * Generates conservative, safety-bounded initial daily targets.
 * Avoids aggressive calorie restriction and flags medical/life-stage considerations.
 */
export function calculateDailyTargets(params: {
  weightKg: number;
  heightCm: number;
  dateOfBirth: string;
  biologicalSex: BiologicalSex;
  activityLevel: ActivityLevel;
  primaryGoal: PrimaryGoal;
  safetyFlags?: SafetyFlag[];
  referenceDate?: Date;
}): DailyTargets {
  const ageYears = calculateAgeYears(params.dateOfBirth, params.referenceDate);
  const bmr = calculateBmr({
    weightKg: params.weightKg,
    heightCm: params.heightCm,
    ageYears,
    biologicalSex: params.biologicalSex,
  });
  const maintenanceCalories = calculateMaintenanceCalories(bmr, params.activityLevel);
  const safetyFlags = params.safetyFlags ?? [];
  const hasSafetyNotice = safetyFlags.length > 0;

  let adjustment = 0;
  if (params.primaryGoal === "lose_weight" || params.primaryGoal === "reduce_body_fat") {
    // Conservative deficit: ~15% of maintenance, capped between 300 and 500 kcal
    adjustment = -Math.min(500, Math.max(300, Math.round(maintenanceCalories * 0.15)));
  } else if (params.primaryGoal === "build_muscle") {
    adjustment = 200;
  }

  // If pregnancy, breastfeeding, or eating disorder history is flagged, default to maintenance
  if (
    safetyFlags.includes("pregnancy") ||
    safetyFlags.includes("breastfeeding") ||
    safetyFlags.includes("eating_disorder_history")
  ) {
    adjustment = 0;
  }

  const safetyFloor = params.biologicalSex === "female" ? 1300 : 1550;
  const calorieTarget = Math.max(safetyFloor, Math.round((maintenanceCalories + adjustment) / 10) * 10);
  const calorieRangeMin = Math.max(safetyFloor, calorieTarget - 100);
  const calorieRangeMax = calorieTarget + 100;

  // Protein: ~1.4g/kg for weight loss or muscle support, capped reasonably
  const proteinPerKg =
    params.primaryGoal === "lose_weight" ||
    params.primaryGoal === "reduce_body_fat" ||
    params.primaryGoal === "build_muscle"
      ? 1.4
      : 1.2;
  const proteinG = Math.round(Math.min(180, Math.max(60, params.weightKg * proteinPerKg)));
  const fatG = Math.round((calorieTarget * 0.28) / 9);
  const remainingKcalForCarbs = Math.max(0, calorieTarget - proteinG * 4 - fatG * 9);
  const carbsG = Math.round(remainingKcalForCarbs / 4);
  const fibreG = params.biologicalSex === "female" ? 26 : 32;

  // Hydration estimate: ~30-35 ml per kg, bounded between 1800ml and 3500ml
  const waterMl = Math.round(Math.min(3500, Math.max(1800, params.weightKg * 32)) / 100) * 100;

  let safetyMessage: string | undefined;
  if (hasSafetyNotice) {
    safetyMessage =
      "You noted circumstances that benefit from personalised medical or dietitian guidance. Targets are set conservatively as estimates only and can be adjusted anytime.";
  }

  return {
    bmr,
    maintenanceCalories,
    calorieTarget,
    calorieRangeMin,
    calorieRangeMax,
    proteinG,
    carbsG,
    fatG,
    fibreG,
    waterMl,
    hasSafetyNotice,
    safetyMessage,
  };
}

/**
 * Deterministic food nutrient calculation (Section 4.2 of PRD):
 * intake = nutrient per 100g * quantity_in_grams / 100
 * Avoids intermediate rounding; rounds only at display/snapshot boundary to 1 decimal.
 */
export function calculateFoodNutrients(per100g: Nutrients, gramsEquivalent: number): Nutrients {
  const safeGrams = Math.max(0, gramsEquivalent);
  const factor = safeGrams / 100;
  return {
    calories: round1(per100g.calories * factor),
    protein: round1(per100g.protein * factor),
    carbs: round1(per100g.carbs * factor),
    fat: round1(per100g.fat * factor),
    fibre: round1(per100g.fibre * factor),
  };
}

export function calculateServingGrams(serving: FoodServing, quantity: number): number {
  return round1(Math.max(0, quantity) * serving.gramsEquivalent);
}

export function calculateFoodNutrientsForServing(
  food: FoodRecord,
  serving: FoodServing,
  quantity: number
): { gramsEquivalent: number; nutrients: Nutrients } {
  const gramsEquivalent = calculateServingGrams(serving, quantity);
  return {
    gramsEquivalent,
    nutrients: calculateFoodNutrients(food.per100g, gramsEquivalent),
  };
}

/**
 * Sum nutrients without premature rounding.
 */
export function sumNutrients(list: Nutrients[]): Nutrients {
  let calories = 0;
  let protein = 0;
  let carbs = 0;
  let fat = 0;
  let fibre = 0;

  for (const item of list) {
    calories += item.calories;
    protein += item.protein;
    carbs += item.carbs;
    fat += item.fat;
    fibre += item.fibre;
  }

  return {
    calories: Math.round(calories),
    protein: round1(protein),
    carbs: round1(carbs),
    fat: round1(fat),
    fibre: round1(fibre),
  };
}

export function sumMealNutrients(meal: MealEntry): Nutrients {
  return sumNutrients(meal.items.map((i) => i.nutrients));
}

export function sumDailyMeals(meals: MealEntry[], localDate: string): Nutrients {
  const dayMeals = meals.filter((m) => m.localDate === localDate);
  const allItems = dayMeals.flatMap((m) => m.items.map((i) => i.nutrients));
  return sumNutrients(allItems);
}

/**
 * Format a Date into YYYY-MM-DD in the user's IANA timezone (default Africa/Lagos).
 */
export function getLocalDateString(date: Date | string = new Date(), timezone = "Africa/Lagos"): string {
  const d = typeof date === "string" ? new Date(date) : date;
  try {
    const formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    return formatter.format(d);
  } catch {
    return d.toISOString().slice(0, 10);
  }
}

export function shiftLocalDate(localDate: string, deltaDays: number): string {
  const [y, m, d] = localDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

export function formatReadableDate(localDate: string): string {
  const [y, m, d] = localDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(dt);
}

/**
 * Compute moving average for weight chart (clearly labelled as smoothed trend).
 */
export function buildWeightTrendSeries(logs: WeightLog[], windowSize = 7) {
  const sorted = [...logs].sort((a, b) => a.loggedAt.localeCompare(b.loggedAt));
  return sorted.map((entry, idx) => {
    const start = Math.max(0, idx - windowSize + 1);
    const slice = sorted.slice(start, idx + 1);
    const avg = slice.reduce((acc, item) => acc + item.weightKg, 0) / slice.length;
    return {
      id: entry.id,
      date: entry.localDate,
      label: entry.localDate.slice(5),
      weightKg: entry.weightKg,
      movingAvgKg: round1(avg),
      note: entry.note,
    };
  });
}

/**
 * Estimate workout calories using conservative MET values (always labelled as an estimate).
 */
export function estimateWorkoutCalories(params: {
  category: string;
  durationMinutes: number;
  intensity: "light" | "moderate" | "vigorous";
  weightKg: number;
}): number {
  const baseMet: Record<string, number> = {
    walking: 3.5,
    running: 8.5,
    cycling: 6.8,
    strength: 5.0,
    home_workout: 5.5,
    yoga: 3.0,
    dance: 5.5,
    swimming: 7.0,
    sports: 6.5,
    other: 4.5,
  };
  const intensityFactor =
    params.intensity === "light" ? 0.8 : params.intensity === "vigorous" ? 1.25 : 1.0;
  const met = (baseMet[params.category] ?? 4.5) * intensityFactor;
  // Standard formula: kcal = MET * weight(kg) * duration(hours)
  return Math.round(met * params.weightKg * (params.durationMinutes / 60));
}

export function calculateSleepDurationMinutes(bedtimeIso: string, wakeTimeIso: string): number {
  const start = new Date(bedtimeIso).getTime();
  const end = new Date(wakeTimeIso).getTime();
  if (Number.isNaN(start) || Number.isNaN(end)) return 0;
  let diff = Math.round((end - start) / 60000);
  if (diff <= 0) {
    diff += 24 * 60;
  }
  return Math.max(15, Math.min(1440, diff));
}

/**
 * Deterministic recipe nutrition (Section 4.3 of PRD):
 * Sums ingredient nutrients without premature rounding, then divides by servings.
 */
export function calculateRecipeNutrients(
  ingredientNutrients: Nutrients[],
  servingsCount: number
): { total: Nutrients; perServing: Nutrients } {
  const safeServings = Math.max(1, servingsCount);
  let calories = 0;
  let protein = 0;
  let carbs = 0;
  let fat = 0;
  let fibre = 0;

  for (const n of ingredientNutrients) {
    calories += n.calories;
    protein += n.protein;
    carbs += n.carbs;
    fat += n.fat;
    fibre += n.fibre;
  }

  return {
    total: {
      calories: Math.round(calories),
      protein: round1(protein),
      carbs: round1(carbs),
      fat: round1(fat),
      fibre: round1(fibre),
    },
    perServing: {
      calories: Math.round(calories / safeServings),
      protein: round1(protein / safeServings),
      carbs: round1(carbs / safeServings),
      fat: round1(fat / safeServings),
      fibre: round1(fibre / safeServings),
    },
  };
}

export interface WeeklyCheckInSummary {
  avgCalories: number;
  avgProteinG: number;
  daysMealsLogged: number;
  daysHydrated: number;
  workoutSessions: number;
  currentWeekAvgWeightKg: number | null;
  priorWeekAvgWeightKg: number | null;
  weightTrendDeltaKg: number | null;
}

export function buildWeeklyCheckIn(params: {
  today: string;
  meals: MealEntry[];
  waterLogs: { localDate: string; amountMl: number }[];
  weightLogs: WeightLog[];
  workouts: { localDate: string }[];
  waterTargetMl: number;
}): WeeklyCheckInSummary {
  const thisWeekDates = Array.from({ length: 7 }, (_, i) => shiftLocalDate(params.today, -i));
  const priorWeekDates = Array.from({ length: 7 }, (_, i) => shiftLocalDate(params.today, -7 - i));

  const mealDayTotals = thisWeekDates
    .map((d) => sumDailyMeals(params.meals, d))
    .filter((t) => t.calories > 0);

  const daysMealsLogged = mealDayTotals.length;
  const avgCalories =
    daysMealsLogged > 0
      ? Math.round(mealDayTotals.reduce((s, t) => s + t.calories, 0) / daysMealsLogged)
      : 0;
  const avgProteinG =
    daysMealsLogged > 0
      ? round1(mealDayTotals.reduce((s, t) => s + t.protein, 0) / daysMealsLogged)
      : 0;

  const daysHydrated = thisWeekDates.filter((d) => {
    const total = params.waterLogs
      .filter((w) => w.localDate === d)
      .reduce((s, w) => s + w.amountMl, 0);
    return total >= params.waterTargetMl * 0.8;
  }).length;

  const workoutSessions = params.workouts.filter((w) => thisWeekDates.includes(w.localDate)).length;

  const thisWeekWeights = params.weightLogs.filter((w) => thisWeekDates.includes(w.localDate));
  const priorWeekWeights = params.weightLogs.filter((w) => priorWeekDates.includes(w.localDate));

  const currentWeekAvgWeightKg =
    thisWeekWeights.length > 0
      ? round1(thisWeekWeights.reduce((s, w) => s + w.weightKg, 0) / thisWeekWeights.length)
      : null;
  const priorWeekAvgWeightKg =
    priorWeekWeights.length > 0
      ? round1(priorWeekWeights.reduce((s, w) => s + w.weightKg, 0) / priorWeekWeights.length)
      : null;

  const weightTrendDeltaKg =
    currentWeekAvgWeightKg !== null && priorWeekAvgWeightKg !== null
      ? round1(currentWeekAvgWeightKg - priorWeekAvgWeightKg)
      : null;

  return {
    avgCalories,
    avgProteinG,
    daysMealsLogged,
    daysHydrated,
    workoutSessions,
    currentWeekAvgWeightKg,
    priorWeekAvgWeightKg,
    weightTrendDeltaKg,
  };
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}
