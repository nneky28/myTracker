"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Copy,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useWellness } from "@/lib/store";
import { searchFoods } from "@/data/foods";
import {
  calculateFoodNutrientsForServing,
  shiftLocalDate,
  sumNutrients,
} from "@/lib/nutrition-engine";
import type { FoodRecord, MealType } from "@/types/wellness";

const MEAL_SLOTS: { value: MealType; label: string }[] = [
  { value: "breakfast", label: "Breakfast" },
  { value: "lunch", label: "Lunch" },
  { value: "dinner", label: "Dinner" },
  { value: "snack", label: "Snack" },
];

export default function MealPlannerPage() {
  const {
    state,
    today,
    allFoods,
    activeCalorieTarget,
    activeMacroTargets,
    addMealPlan,
    deleteMealPlan,
    copyMealPlanDay,
    addMeal,
  } = useWellness();

  const [selectedDate, setSelectedDate] = useState(today);
  const [mealType, setMealType] = useState<MealType>("lunch");
  const [query, setQuery] = useState("");

  const weekDates = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const dateStr = shiftLocalDate(today, i);
      const dt = new Date(`${dateStr}T12:00:00Z`);
      const dayName = new Intl.DateTimeFormat("en-US", {
        weekday: "short",
        timeZone: "UTC",
      }).format(dt);
      const dayNum = dateStr.slice(8);
      return { dateStr, dayName, dayNum };
    });
  }, [today]);

  const dayPlans = useMemo(
    () => state.mealPlans.filter((p) => p.planDate === selectedDate),
    [state.mealPlans, selectedDate]
  );

  const plannedTotals = useMemo(
    () => sumNutrients(dayPlans.map((p) => p.nutrients)),
    [dayPlans]
  );

  const searchResults = useMemo(
    () => searchFoods(allFoods, query, "All").slice(0, 12),
    [allFoods, query]
  );

  const checkAllergyMatch = (text: string): string | null => {
    if (state.profile.allergies.length === 0) return null;
    const lower = text.toLowerCase();
    for (const allergy of state.profile.allergies) {
      if (allergy && lower.includes(allergy.toLowerCase())) {
        return allergy;
      }
    }
    return null;
  };

  const handleAddFoodToPlan = (food: FoodRecord) => {
    const defServing = food.servings.find((s) => s.isDefault) ?? food.servings[0];
    const calc = calculateFoodNutrientsForServing(food, defServing, 1);
    addMealPlan({
      planDate: selectedDate,
      mealType,
      foodId: food.id,
      foodName: food.name,
      servingLabel: defServing.label,
      servingUnit: defServing.unit,
      quantity: 1,
      gramsEquivalent: calc.gramsEquivalent,
      nutrients: calc.nutrients,
      verificationStatus: food.verificationStatus,
    });
  };

  return (
    <AppShell
      title="Meal planner"
      subtitle="Plan Nigerian and international meals ahead of time, check estimated daily totals, and log in one tap."
      action={
        <button
          type="button"
          onClick={() => copyMealPlanDay(selectedDate, shiftLocalDate(selectedDate, 1))}
          disabled={dayPlans.length === 0}
          className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-3.5 py-2 text-[12px] font-semibold text-forest transition hover:border-sage disabled:opacity-40"
        >
          <Copy size={14} /> Copy day to next
        </button>
      }
    >
      {/* 7-Day Selector */}
      <div className="mb-5 grid grid-cols-7 gap-1 sm:gap-2">
        {weekDates.map((d) => {
          const isSelected = d.dateStr === selectedDate;
          const count = state.mealPlans.filter((p) => p.planDate === d.dateStr).length;
          return (
            <button
              key={d.dateStr}
              onClick={() => setSelectedDate(d.dateStr)}
              className={`flex flex-col items-center rounded-xl border py-2 transition sm:rounded-2xl sm:py-3 ${
                isSelected
                  ? "border-forest bg-forest text-white"
                  : "border-line bg-white text-ink hover:border-sage"
              }`}
            >
              <span className={`text-[9px] sm:text-[10px] ${isSelected ? "text-[#C6D5C9]" : "text-muted"}`}>
                {d.dayName.slice(0, 2)}
              </span>
              <span className="mt-0.5 text-[13px] font-semibold sm:text-[15px]">{d.dayNum}</span>
              <span
                className={`mt-1 h-1.5 w-1.5 rounded-full ${
                  count > 0 ? (isSelected ? "bg-[#C4D7B9]" : "bg-forest") : "bg-transparent"
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* Planned Totals Bar */}
      <div className="mb-6 grid grid-cols-2 gap-3 rounded-2xl border border-line bg-white p-4 shadow-soft sm:grid-cols-5">
        <div>
          <p className="text-[10px] text-muted">Planned energy</p>
          <p className="text-[16px] font-semibold text-forest">
            {plannedTotals.calories}{" "}
            <span className="text-[10px] font-normal text-muted">/ {activeCalorieTarget} kcal</span>
          </p>
        </div>
        <div>
          <p className="text-[10px] text-muted">Protein</p>
          <p className="text-[16px] font-semibold">
            {plannedTotals.protein}g{" "}
            <span className="text-[10px] font-normal text-muted">/ {activeMacroTargets.protein}g</span>
          </p>
        </div>
        <div>
          <p className="text-[10px] text-muted">Carbs</p>
          <p className="text-[16px] font-semibold">{plannedTotals.carbs}g</p>
        </div>
        <div>
          <p className="text-[10px] text-muted">Fat</p>
          <p className="text-[16px] font-semibold">{plannedTotals.fat}g</p>
        </div>
        <div>
          <p className="text-[10px] text-muted">Fibre</p>
          <p className="text-[16px] font-semibold">{plannedTotals.fibre}g</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        {/* Left: Planned Meals by Slot */}
        <div className="space-y-4">
          {MEAL_SLOTS.map((slot) => {
            const slotItems = dayPlans.filter((p) => p.mealType === slot.value);
            return (
              <div
                key={slot.value}
                className="rounded-[22px] border border-line bg-white p-5 shadow-soft"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-[15px] font-semibold">{slot.label}</h2>
                  <button
                    type="button"
                    onClick={() => setMealType(slot.value)}
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                      mealType === slot.value
                        ? "bg-forest text-white"
                        : "bg-[#EFF4EC] text-forest"
                    }`}
                  >
                    {mealType === slot.value ? "Adding here" : "Select slot"}
                  </button>
                </div>

                {slotItems.length === 0 ? (
                  <p className="mt-3 text-[12px] text-muted">
                    Nothing planned for {slot.label.toLowerCase()} yet.
                  </p>
                ) : (
                  <div className="mt-3 space-y-2">
                    {slotItems.map((item) => {
                      const allergyHit = checkAllergyMatch(item.foodName);
                      return (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-line bg-canvas/50 px-3.5 py-2.5"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-semibold">{item.foodName}</p>
                            <p className="text-[11px] text-muted">
                              {item.servingLabel} ({item.gramsEquivalent}g) ·{" "}
                              {Math.round(item.nutrients.calories)} kcal · P {item.nutrients.protein}g
                            </p>
                            {allergyHit && (
                              <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#FDF3E7] px-2 py-0.5 text-[10px] font-semibold text-[#9A5B13]">
                                <AlertTriangle size={11} /> Check allergy: {allergyHit}
                              </p>
                            )}
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              title="Log to meal diary"
                              onClick={() =>
                                addMeal({
                                  mealType: item.mealType,
                                  name: item.foodName,
                                  loggedAt: new Date().toISOString(),
                                  localDate: selectedDate,
                                  items: [
                                    {
                                      id: `pl_${Date.now()}`,
                                      foodId: item.foodId,
                                      foodVersion: 1,
                                      foodName: item.foodName,
                                      quantity: item.quantity,
                                      servingLabel: item.servingLabel,
                                      servingUnit: item.servingUnit,
                                      gramsEquivalent: item.gramsEquivalent,
                                      nutrients: item.nutrients,
                                      verificationStatus: item.verificationStatus,
                                    },
                                  ],
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-[#EAF0E8] px-2.5 py-1.5 text-[11px] font-semibold text-forest hover:bg-[#DCE7D9]"
                            >
                              <CheckCircle2 size={12} /> Log
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteMealPlan(item.id)}
                              className="rounded-lg p-1.5 text-muted hover:text-[#A44A4A]"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Right: Quick Food & Recipe Picker */}
        <div className="h-fit rounded-[22px] border border-line bg-white p-5 shadow-soft sm:p-6">
          <div className="flex items-center gap-2">
            <CalendarDays size={17} className="text-forest" />
            <h2 className="text-[16px] font-semibold">
              Add to <span className="capitalize text-forest">{mealType}</span>
            </h2>
          </div>
          <p className="mt-1 text-[12px] text-muted">
            Always verify ingredients if you have allergies—estimates cannot guarantee allergen-free
            preparation.
          </p>

          <div className="relative mt-4">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Nigerian & international foods..."
              className="w-full rounded-xl border border-line bg-canvas py-2.5 pl-10 pr-3.5 text-[12px] outline-none focus:border-forest"
            />
          </div>

          <div className="mt-4 max-h-[420px] divide-y divide-line overflow-y-auto pr-1">
            {searchResults.map((food) => {
              const defServing = food.servings[0];
              const calc = calculateFoodNutrientsForServing(food, defServing, 1);
              return (
                <div key={food.id} className="flex items-center justify-between gap-2 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold">{food.name}</p>
                    <p className="text-[11px] text-muted">
                      {defServing.label} · {Math.round(calc.nutrients.calories)} kcal
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAddFoodToPlan(food)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#EFF4EC] px-3 py-1.5 text-[11px] font-semibold text-forest hover:bg-[#DFEBDC]"
                  >
                    <Plus size={13} /> Plan
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
