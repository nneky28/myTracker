export type BiologicalSex = "female" | "male";

export type ActivityLevel =
  | "sedentary"
  | "lightly_active"
  | "moderately_active"
  | "very_active"
  | "extremely_active";

export type PrimaryGoal =
  | "lose_weight"
  | "reduce_body_fat"
  | "maintain_weight"
  | "build_muscle"
  | "improve_fitness"
  | "improve_eating_habits";

export type UnitSystem = "metric" | "imperial";

export type SafetyFlag =
  | "pregnancy"
  | "breastfeeding"
  | "medical_condition"
  | "eating_disorder_history";

export interface UserProfile {
  id: string;
  email?: string;
  displayName: string;
  dateOfBirth: string; // YYYY-MM-DD
  biologicalSex: BiologicalSex;
  heightCm: number;
  currentWeightKg: number;
  startingWeightKg: number;
  targetWeightKg: number;
  unitSystem: UnitSystem;
  timezone: string;
  primaryGoal: PrimaryGoal;
  secondaryGoals: PrimaryGoal[];
  activityLevel: ActivityLevel;
  dietType: string;
  allergies: string[];
  foodsToAvoid: string[];
  mealFrequency: number;
  preferredExerciseTime?: string;
  sleepScheduleBedtime?: string;
  sleepScheduleWake?: string;
  fastingEnabled: boolean;
  safetyFlags: SafetyFlag[];
  onboardingCompleted: boolean;
  onboardingStep: number;
}

export interface UserPreferences {
  waterContainersMl: number[];
  startOfWeek: "monday" | "sunday";
  preferredServingUnit: "household" | "metric";
  addExerciseCaloriesToAllowance: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
  reminders: ReminderSetting[];
}

export interface ReminderSetting {
  id: string;
  type: "meal" | "hydration" | "weight" | "workout" | "sleep" | "habit";
  label: string;
  enabled: boolean;
  timeLocal: string; // HH:mm
}

export type FoodCategory =
  | "Rice and grains"
  | "Swallows"
  | "Soups and stews"
  | "Beans and legumes"
  | "Proteins"
  | "Fruits"
  | "Vegetables"
  | "Snacks and local foods"
  | "International"
  | "Dairy & drinks";

export type VerificationStatus =
  | "verified"
  | "recipe_estimate"
  | "user_estimate"
  | "ai_suggestion";

export interface FoodServing {
  id: string;
  label: string;
  unit: string; // wrap, ladle, bowl, serving spoon, cup, piece, slice, g, ml
  gramsEquivalent: number;
  isDefault?: boolean;
}

export interface Nutrients {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fibre: number;
}

export interface FoodRecord {
  id: string;
  name: string;
  aliases: string[];
  category: FoodCategory;
  cuisine: "Nigerian" | "International" | "Custom";
  preparationMethod: string;
  description: string;
  per100g: Nutrients;
  servings: FoodServing[];
  source: string;
  verificationStatus: VerificationStatus;
  confidenceLevel: "high" | "medium" | "low";
  version: number;
  isCustom?: boolean;
  reviewedAt: string;
}

export type MealType = "breakfast" | "lunch" | "dinner" | "snack" | "other";

export interface MealItem {
  id: string;
  foodId?: string;
  foodVersion: number;
  foodName: string;
  quantity: number;
  servingLabel: string;
  servingUnit: string;
  gramsEquivalent: number;
  nutrients: Nutrients;
  verificationStatus: VerificationStatus;
}

export interface MealEntry {
  id: string;
  mealType: MealType;
  name: string;
  loggedAt: string; // ISO string
  localDate: string; // YYYY-MM-DD in user's timezone
  items: MealItem[];
  notes?: string;
}

export interface WaterLog {
  id: string;
  amountMl: number;
  loggedAt: string;
  localDate: string;
}

export interface WeightLog {
  id: string;
  weightKg: number;
  loggedAt: string;
  localDate: string;
  note?: string;
}

export interface BodyMeasurementLog {
  id: string;
  loggedAt: string;
  localDate: string;
  waistCm?: number;
  hipsCm?: number;
  chestCm?: number;
  thighCm?: number;
  upperArmCm?: number;
  neckCm?: number;
  bodyFatPct?: number;
  customLabel?: string;
  customValue?: number;
  note?: string;
}

export type WorkoutCategory =
  | "walking"
  | "running"
  | "cycling"
  | "strength"
  | "home_workout"
  | "yoga"
  | "dance"
  | "swimming"
  | "sports"
  | "other";

export interface WorkoutExercise {
  id: string;
  name: string;
  sets?: number;
  reps?: number;
  weightKg?: number;
}

export interface WorkoutLog {
  id: string;
  category: WorkoutCategory;
  name: string;
  loggedAt: string;
  localDate: string;
  durationMinutes: number;
  intensity: "light" | "moderate" | "vigorous";
  estimatedCaloriesKcal: number;
  distanceKm?: number;
  steps?: number;
  exercises: WorkoutExercise[];
  notes?: string;
}

export interface FastingSession {
  id: string;
  preset: string; // "12:12" | "14:10" | "16:8" | "custom"
  plannedHours: number;
  startedAt: string;
  endedAt?: string;
  status: "active" | "completed" | "cancelled";
  note?: string;
}

export interface SleepLog {
  id: string;
  bedtime: string;
  wakeTime: string;
  localDate: string;
  durationMinutes: number;
  quality: 1 | 2 | 3 | 4 | 5;
  note?: string;
}

export type GoalType = "body" | "nutrition" | "hydration" | "activity" | "lifestyle";

export interface WellnessGoal {
  id: string;
  goalType: GoalType;
  title: string;
  status: "active" | "paused" | "completed";
  effectiveFrom: string; // YYYY-MM-DD
  effectiveTo?: string;
  dailyCalorieTarget?: number;
  proteinTargetG?: number;
  carbsTargetG?: number;
  fatTargetG?: number;
  fibreTargetG?: number;
  dailyWaterTargetMl?: number;
  targetWeightKg?: number;
  weeklyWorkoutTarget?: number;
  sleepTargetHours?: number;
  note?: string;
}

export interface DailyTargets {
  bmr: number;
  maintenanceCalories: number;
  calorieTarget: number;
  calorieRangeMin: number;
  calorieRangeMax: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fibreG: number;
  waterMl: number;
  hasSafetyNotice: boolean;
  safetyMessage?: string;
}

export interface RecipeIngredient {
  id: string;
  foodId: string;
  foodName: string;
  servingLabel: string;
  quantity: number;
  gramsEquivalent: number;
  nutrients: Nutrients;
}

export interface RecipeRecord {
  id: string;
  name: string;
  cookingMethod: string;
  servingsCount: number;
  cookedYieldGrams?: number;
  ingredients: RecipeIngredient[];
  totalNutrients: Nutrients;
  perServingNutrients: Nutrients;
  version: number;
  createdAt: string;
}

export interface MealPlanEntry {
  id: string;
  planDate: string; // YYYY-MM-DD
  mealType: MealType;
  foodId?: string;
  foodName: string;
  servingLabel: string;
  servingUnit: string;
  quantity: number;
  gramsEquivalent: number;
  nutrients: Nutrients;
  verificationStatus: VerificationStatus;
  note?: string;
}

export interface AppDataState {
  profile: UserProfile;
  preferences: UserPreferences;
  goals: WellnessGoal[];
  customFoods: FoodRecord[];
  recipes: RecipeRecord[];
  mealPlans: MealPlanEntry[];
  meals: MealEntry[];
  waterLogs: WaterLog[];
  weightLogs: WeightLog[];
  measurements: BodyMeasurementLog[];
  workouts: WorkoutLog[];
  fastingSessions: FastingSession[];
  sleepLogs: SleepLog[];
}
