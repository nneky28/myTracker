import test from "node:test";
import assert from "node:assert/strict";
import {
  buildWeeklyCheckIn,
  calculateBmr,
  calculateDailyTargets,
  calculateFoodNutrientsForServing,
  calculateMaintenanceCalories,
  calculateRecipeNutrients,
  calculateSleepDurationMinutes,
  getLocalDateString,
  sumDailyMeals,
} from "../nutrition-engine.ts";
import { CURATED_FOODS, searchFoods } from "../../data/foods.ts";
import { parseNaturalMealText } from "../natural-meal-parser.ts";
import { isWithinQuietHours } from "../notifications.ts";

test("Mifflin-St Jeor BMR calculation matches PRD formula for women and men", () => {
  // Women: 10*70 + 6.25*165 - 5*30 - 161 = 700 + 1031.25 - 150 - 161 = 1420.25 -> 1420
  assert.equal(
    calculateBmr({ weightKg: 70, heightCm: 165, ageYears: 30, biologicalSex: "female" }),
    1420
  );
  // Men: 10*80 + 6.25*178 - 5*32 + 5 = 800 + 1112.5 - 160 + 5 = 1757.5 -> 1758
  assert.equal(
    calculateBmr({ weightKg: 80, heightCm: 178, ageYears: 32, biologicalSex: "male" }),
    1758
  );
});

test("Maintenance calories and safety-bounded targets protect against aggressive restriction", () => {
  const bmr = calculateBmr({ weightKg: 52, heightCm: 155, ageYears: 30, biologicalSex: "female" });
  const maintenance = calculateMaintenanceCalories(bmr, "sedentary");
  assert.ok(maintenance > bmr);

  const targets = calculateDailyTargets({
    weightKg: 52,
    heightCm: 155,
    dateOfBirth: "1996-05-10",
    biologicalSex: "female",
    activityLevel: "sedentary",
    primaryGoal: "lose_weight",
    referenceDate: new Date("2026-12-13T12:00:00Z"),
  });
  assert.ok(targets.calorieTarget >= 1300, "Female calorie floor enforced");

  const pregnancyTargets = calculateDailyTargets({
    weightKg: 75,
    heightCm: 165,
    dateOfBirth: "1995-01-01",
    biologicalSex: "female",
    activityLevel: "lightly_active",
    primaryGoal: "lose_weight",
    safetyFlags: ["pregnancy"],
    referenceDate: new Date("2026-12-13T12:00:00Z"),
  });
  assert.equal(pregnancyTargets.hasSafetyNotice, true);
  assert.ok(
    Math.abs(pregnancyTargets.calorieTarget - pregnancyTargets.maintenanceCalories) <= 10,
    "Pregnancy flag avoids deficit"
  );
});

test("Household serving conversion and nutrient calculation are deterministic", () => {
  const eba = CURATED_FOODS.find((f) => f.id === "ng-eba");
  assert.ok(eba);
  const wrapServing = eba.servings[0]; // 220g
  const result = calculateFoodNutrientsForServing(eba, wrapServing, 2);
  assert.equal(result.gramsEquivalent, 440);
  // 144 * 4.4 = 633.6
  assert.equal(result.nutrients.calories, 633.6);
});

test("Food search supports Nigerian aliases and category filters", () => {
  const byAlias = searchFoods(CURATED_FOODS, "garri");
  assert.ok(byAlias.some((f) => f.id === "ng-eba"));

  const okro = searchFoods(CURATED_FOODS, "okro", "Soups and stews");
  assert.ok(okro.some((f) => f.id === "ng-okra-soup"));
});

test("Daily meal aggregation respects localDate boundaries", () => {
  const totals = sumDailyMeals(
    [
      {
        id: "m1",
        mealType: "breakfast",
        name: "Moi moi",
        loggedAt: "2026-12-13T08:00:00Z",
        localDate: "2026-12-13",
        items: [
          {
            id: "i1",
            foodVersion: 1,
            foodName: "Moi moi",
            quantity: 2,
            servingLabel: "1 medium wrap",
            servingUnit: "wrap",
            gramsEquivalent: 300,
            nutrients: { calories: 468, protein: 25.8, carbs: 52.5, fat: 17.4, fibre: 12.3 },
            verificationStatus: "recipe_estimate",
          },
        ],
      },
      {
        id: "m2",
        mealType: "dinner",
        name: "Yesterday meal",
        loggedAt: "2026-12-12T20:00:00Z",
        localDate: "2026-12-12",
        items: [
          {
            id: "i2",
            foodVersion: 1,
            foodName: "Jollof rice",
            quantity: 1,
            servingLabel: "1 bowl",
            servingUnit: "bowl",
            gramsEquivalent: 250,
            nutrients: { calories: 405, protein: 7.8, carbs: 67, fat: 11.5, fibre: 3.5 },
            verificationStatus: "recipe_estimate",
          },
        ],
      },
    ],
    "2026-12-13"
  );
  assert.equal(totals.calories, 468);
  assert.equal(totals.protein, 25.8);
});

test("Timezone local date formatting and overnight sleep duration", () => {
  // 23:30 UTC on Dec 12 is 00:30 WAT (Africa/Lagos, UTC+1) on Dec 13
  assert.equal(getLocalDateString("2026-12-12T23:30:00Z", "Africa/Lagos"), "2026-12-13");
  const sleepMins = calculateSleepDurationMinutes("2026-12-12T23:00:00", "2026-12-13T06:30:00");
  assert.equal(sleepMins, 450);
});

test("Recipe builder calculates exact total and per-serving nutrition", () => {
  const result = calculateRecipeNutrients(
    [
      { calories: 400, protein: 12.5, carbs: 60.2, fat: 10.4, fibre: 4.0 },
      { calories: 200, protein: 27.5, carbs: 0, fat: 9.6, fibre: 0 },
    ],
    4
  );
  assert.equal(result.total.calories, 600);
  assert.equal(result.total.protein, 40);
  assert.equal(result.perServing.calories, 150);
  assert.equal(result.perServing.protein, 10);
  assert.equal(result.perServing.fat, 5);
});

test("Weekly check-in aggregates 7-day averages and compares weight vs prior week", () => {
  const summary = buildWeeklyCheckIn({
    today: "2026-12-13",
    meals: [
      {
        id: "m1",
        mealType: "lunch",
        name: "Jollof & chicken",
        loggedAt: "2026-12-13T12:00:00Z",
        localDate: "2026-12-13",
        items: [
          {
            id: "i1",
            foodVersion: 1,
            foodName: "Jollof",
            quantity: 1,
            servingLabel: "1 bowl",
            servingUnit: "bowl",
            gramsEquivalent: 250,
            nutrients: { calories: 1600, protein: 90, carbs: 160, fat: 50, fibre: 24 },
            verificationStatus: "recipe_estimate",
          },
        ],
      },
    ],
    waterLogs: [
      { localDate: "2026-12-13", amountMl: 2200 },
      { localDate: "2026-12-12", amountMl: 1000 },
    ],
    weightLogs: [
      { id: "w1", weightKg: 84.0, loggedAt: "2026-12-03T07:00:00Z", localDate: "2026-12-03" },
      { id: "w2", weightKg: 83.0, loggedAt: "2026-12-13T07:00:00Z", localDate: "2026-12-13" },
    ],
    workouts: [{ localDate: "2026-12-11" }, { localDate: "2026-12-13" }],
    waterTargetMl: 2500,
  });

  assert.equal(summary.avgCalories, 1600);
  assert.equal(summary.daysHydrated, 1);
  assert.equal(summary.workoutSessions, 2);
  assert.equal(summary.currentWeekAvgWeightKg, 83.0);
  assert.equal(summary.priorWeekAvgWeightKg, 84.0);
  assert.equal(summary.weightTrendDeltaKg, -1.0);
});

test("Natural-language meal parser matches PRD Nigerian meal example deterministically", () => {
  const proposal = parseNaturalMealText(
    "I ate two wraps of eba with egusi soup and grilled fish",
    CURATED_FOODS
  );
  assert.equal(proposal.items.length, 3);
  assert.equal(proposal.items[0].foodId, "ng-eba");
  assert.equal(proposal.items[0].quantity, 2);
  assert.equal(proposal.items[0].gramsEquivalent, 440);
  assert.equal(proposal.items[1].foodId, "ng-egusi-soup");
  assert.equal(proposal.items[2].foodId, "ng-titus-fish");

  const gramsProposal = parseNaturalMealText("200g jollof rice", CURATED_FOODS);
  assert.equal(gramsProposal.items.length, 1);
  assert.equal(gramsProposal.items[0].gramsEquivalent, 200);
});

test("Notification quiet hours handle overnight windows accurately", () => {
  assert.equal(isWithinQuietHours("23:15", "22:00", "07:00"), true);
  assert.equal(isWithinQuietHours("06:30", "22:00", "07:00"), true);
  assert.equal(isWithinQuietHours("14:00", "22:00", "07:00"), false);
});
