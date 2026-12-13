"use client";

import React, { useMemo, useState } from "react";
import {
  BadgeCheck,
  ChefHat,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Info,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Utensils,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useWellness } from "@/lib/store";
import { FOOD_CATEGORIES, searchFoods } from "@/data/foods";
import { parseNaturalMealText, type ParsedMealProposal } from "@/lib/natural-meal-parser";
import {
  calculateFoodNutrientsForServing,
  calculateRecipeNutrients,
  formatReadableDate,
  shiftLocalDate,
  sumDailyMeals,
  sumMealNutrients,
  sumNutrients,
} from "@/lib/nutrition-engine";
import type {
  FoodCategory,
  FoodRecord,
  MealEntry,
  MealItem,
  MealType,
  RecipeIngredient,
} from "@/types/wellness";

const MEAL_TYPES: { value: MealType; label: string }[] = [
  { value: "breakfast", label: "Breakfast" },
  { value: "lunch", label: "Lunch" },
  { value: "dinner", label: "Dinner" },
  { value: "snack", label: "Snack" },
  { value: "other", label: "Other" },
];

export default function NutritionPage() {
  const {
    state,
    today,
    allFoods,
    recentFoods,
    activeCalorieTarget,
    activeMacroTargets,
    addMeal,
    updateMeal,
    deleteMeal,
    duplicateMealToDate,
    addCustomFood,
    addRecipe,
    deleteRecipe,
  } = useWellness();

  const [modeTab, setModeTab] = useState<"diary" | "recipes">("diary");
  const [selectedDate, setSelectedDate] = useState(today);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [selectedFood, setSelectedFood] = useState<FoodRecord | null>(null);
  const [selectedServingId, setSelectedServingId] = useState<string>("");
  const [quantity, setQuantity] = useState("1");
  const [mealType, setMealType] = useState<MealType>("lunch");
  const [mealNote, setMealNote] = useState("");

  // Multi-item plate builder
  const [plateItems, setPlateItems] = useState<MealItem[]>([]);
  const [plateName, setPlateName] = useState("");

  // Smart natural-language meal parser (requires explicit confirmation)
  const [nlpText, setNlpText] = useState("");
  const [nlpProposal, setNlpProposal] = useState<ParsedMealProposal | null>(null);

  // In-place meal editing
  const [editingMeal, setEditingMeal] = useState<MealEntry | null>(null);

  // Custom food modal state
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [cfName, setCfName] = useState("");
  const [cfCategory, setCfCategory] = useState<FoodCategory>("Snacks and local foods");
  const [cfServingLabel, setCfServingLabel] = useState("1 serving");
  const [cfServingGrams, setCfServingGrams] = useState("100");
  const [cfCalories, setCfCalories] = useState("");
  const [cfProtein, setCfProtein] = useState("0");
  const [cfCarbs, setCfCarbs] = useState("0");
  const [cfFat, setCfFat] = useState("0");
  const [cfFibre, setCfFibre] = useState("0");

  // Recipe builder state
  const [recName, setRecName] = useState("");
  const [recMethod, setRecMethod] = useState("Homemade pot");
  const [recServings, setRecServings] = useState("4");
  const [recIngredients, setRecIngredients] = useState<RecipeIngredient[]>([]);
  const [recSearch, setRecSearch] = useState("");

  const filteredFoods = useMemo(
    () => searchFoods(allFoods, query, categoryFilter),
    [allFoods, query, categoryFilter]
  );

  const recipeSearchResults = useMemo(
    () => searchFoods(allFoods, recSearch, "All").slice(0, 8),
    [allFoods, recSearch]
  );

  const dayMeals = useMemo(
    () => state.meals.filter((m) => m.localDate === selectedDate),
    [state.meals, selectedDate]
  );

  const dailyTotals = useMemo(
    () => sumDailyMeals(state.meals, selectedDate),
    [state.meals, selectedDate]
  );

  const plateTotals = useMemo(
    () => sumNutrients(plateItems.map((i) => i.nutrients)),
    [plateItems]
  );

  const recipePreview = useMemo(
    () =>
      calculateRecipeNutrients(
        recIngredients.map((i) => i.nutrients),
        Math.max(1, parseInt(recServings, 10) || 1)
      ),
    [recIngredients, recServings]
  );

  const openFoodDetail = (food: FoodRecord) => {
    setSelectedFood(food);
    const defaultServing = food.servings.find((s) => s.isDefault) ?? food.servings[0];
    setSelectedServingId(defaultServing.id);
    setQuantity("1");
    setMealNote("");
  };

  const activeServing = useMemo(() => {
    if (!selectedFood) return null;
    return (
      selectedFood.servings.find((s) => s.id === selectedServingId) ?? selectedFood.servings[0]
    );
  }, [selectedFood, selectedServingId]);

  const previewCalc = useMemo(() => {
    if (!selectedFood || !activeServing) return null;
    const qty = parseFloat(quantity);
    if (Number.isNaN(qty) || qty <= 0) return null;
    return calculateFoodNutrientsForServing(selectedFood, activeServing, qty);
  }, [selectedFood, activeServing, quantity]);

  const buildCurrentItem = (): MealItem | null => {
    if (!selectedFood || !activeServing || !previewCalc) return null;
    const qty = parseFloat(quantity);
    if (Number.isNaN(qty) || qty <= 0) return null;
    return {
      id: `draft_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      foodId: selectedFood.id,
      foodVersion: selectedFood.version,
      foodName: selectedFood.name,
      quantity: qty,
      servingLabel: activeServing.label,
      servingUnit: activeServing.unit,
      gramsEquivalent: previewCalc.gramsEquivalent,
      nutrients: previewCalc.nutrients,
      verificationStatus: selectedFood.verificationStatus,
    };
  };

  const handleLogSingleFood = (e: React.FormEvent) => {
    e.preventDefault();
    const item = buildCurrentItem();
    if (!item) return;
    addMeal({
      mealType,
      name: item.foodName,
      loggedAt: new Date().toISOString(),
      localDate: selectedDate,
      notes: mealNote.trim() || undefined,
      items: [item],
    });
    setSelectedFood(null);
  };

  const handleAddToPlate = () => {
    const item = buildCurrentItem();
    if (!item) return;
    setPlateItems((prev) => [...prev, item]);
    setSelectedFood(null);
  };

  const handleSavePlate = (e: React.FormEvent) => {
    e.preventDefault();
    if (plateItems.length === 0) return;
    const defaultName =
      plateName.trim() ||
      plateItems
        .slice(0, 2)
        .map((i) => i.foodName)
        .join(" + ") + (plateItems.length > 2 ? ` + ${plateItems.length - 2} more` : "");

    addMeal({
      mealType,
      name: defaultName,
      loggedAt: new Date().toISOString(),
      localDate: selectedDate,
      items: plateItems,
    });
    setPlateItems([]);
    setPlateName("");
  };

  const handleEditItemQuantity = (itemId: string, newQtyStr: string) => {
    if (!editingMeal) return;
    const newQty = parseFloat(newQtyStr);
    if (Number.isNaN(newQty) || newQty <= 0) return;

    setEditingMeal({
      ...editingMeal,
      items: editingMeal.items.map((item) => {
        if (item.id !== itemId) return item;
        const ratio = newQty / Math.max(0.01, item.quantity);
        return {
          ...item,
          quantity: newQty,
          gramsEquivalent: Math.round(item.gramsEquivalent * ratio * 10) / 10,
          nutrients: {
            calories: Math.round(item.nutrients.calories * ratio * 10) / 10,
            protein: Math.round(item.nutrients.protein * ratio * 10) / 10,
            carbs: Math.round(item.nutrients.carbs * ratio * 10) / 10,
            fat: Math.round(item.nutrients.fat * ratio * 10) / 10,
            fibre: Math.round(item.nutrients.fibre * ratio * 10) / 10,
          },
        };
      }),
    });
  };

  const handleSaveEditedMeal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMeal || editingMeal.items.length === 0) return;
    updateMeal(editingMeal.id, {
      name: editingMeal.name.trim() || "Meal",
      mealType: editingMeal.mealType,
      items: editingMeal.items,
    });
    setEditingMeal(null);
  };

  const handleCreateCustomFood = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cfName.trim() || !cfCalories) return;
    const grams = Math.max(1, parseFloat(cfServingGrams) || 100);
    const created = addCustomFood({
      name: cfName.trim(),
      aliases: [],
      category: cfCategory,
      cuisine: "Custom",
      preparationMethod: "Custom user entry",
      description: "Private custom food added by you.",
      per100g: {
        calories: Math.max(0, parseFloat(cfCalories) || 0),
        protein: Math.max(0, parseFloat(cfProtein) || 0),
        carbs: Math.max(0, parseFloat(cfCarbs) || 0),
        fat: Math.max(0, parseFloat(cfFat) || 0),
        fibre: Math.max(0, parseFloat(cfFibre) || 0),
      },
      servings: [
        {
          id: "cs1",
          label: cfServingLabel.trim() || "1 serving",
          unit: "serving",
          gramsEquivalent: grams,
          isDefault: true,
        },
        { id: "cs2", label: "100g", unit: "g", gramsEquivalent: 100 },
      ],
      source: "User custom entry",
      verificationStatus: "user_estimate",
      confidenceLevel: "medium",
    });
    setCfName("");
    setCfCalories("");
    setShowCustomForm(false);
    openFoodDetail(created);
  };

  const handleAddRecipeIngredient = (food: FoodRecord) => {
    const defServing = food.servings[0];
    const calc = calculateFoodNutrientsForServing(food, defServing, 1);
    setRecIngredients((prev) => [
      ...prev,
      {
        id: `ri_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        foodId: food.id,
        foodName: food.name,
        servingLabel: defServing.label,
        quantity: 1,
        gramsEquivalent: calc.gramsEquivalent,
        nutrients: calc.nutrients,
      },
    ]);
  };

  const handleSaveRecipe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!recName.trim() || recIngredients.length === 0) return;
    const servingsCount = Math.max(1, parseInt(recServings, 10) || 1);
    addRecipe({
      name: recName.trim(),
      cookingMethod: recMethod.trim() || "Homemade",
      servingsCount,
      ingredients: recIngredients,
      totalNutrients: recipePreview.total,
      perServingNutrients: recipePreview.perServing,
    });
    setRecName("");
    setRecIngredients([]);
  };

  const verificationBadge = (status: FoodRecord["verificationStatus"]) => {
    if (status === "verified") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F2EA] px-2 py-0.5 text-[10px] font-semibold text-forest">
          <BadgeCheck size={11} /> Verified data
        </span>
      );
    }
    if (status === "recipe_estimate") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-[#F5F1E6] px-2 py-0.5 text-[10px] font-semibold text-[#7A6228]">
          <Info size={11} /> Recipe estimate
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#EFEFF3] px-2 py-0.5 text-[10px] font-semibold text-[#5B5D6B]">
        User estimate
      </span>
    );
  };

  return (
    <AppShell
      title="Nutrition & food diary"
      subtitle="Build multi-item Nigerian plates, edit portions anytime, or create homemade recipes."
      action={
        <div className="flex items-center gap-2">
          <button
            onClick={() => setModeTab(modeTab === "diary" ? "recipes" : "diary")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-3 py-2 text-[12px] font-semibold text-forest transition hover:border-sage"
          >
            <ChefHat size={14} /> {modeTab === "diary" ? "Recipe builder" : "Back to diary"}
          </button>
          <button
            onClick={() => setShowCustomForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-3 py-2 text-[12px] font-semibold text-white transition hover:bg-[#1B3C2E]"
          >
            <Plus size={14} /> Custom food
          </button>
        </div>
      }
    >
      {/* Custom Food Form */}
      {showCustomForm && (
        <form
          onSubmit={handleCreateCustomFood}
          className="mb-6 rounded-[22px] border border-line bg-white p-5 shadow-soft"
        >
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-[15px] font-semibold">Create private custom food</h2>
            <button type="button" onClick={() => setShowCustomForm(false)} className="text-muted">
              <X size={16} />
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              required
              placeholder="Food name (e.g. Homemade pepper soup)"
              value={cfName}
              onChange={(e) => setCfName(e.target.value)}
              className="rounded-xl border border-line bg-canvas px-3 py-2 text-[12px] sm:col-span-2"
            />
            <select
              value={cfCategory}
              onChange={(e) => setCfCategory(e.target.value as FoodCategory)}
              className="rounded-xl border border-line bg-canvas px-3 py-2 text-[12px]"
            >
              {FOOD_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              placeholder="Default serving (e.g. 1 bowl)"
              value={cfServingLabel}
              onChange={(e) => setCfServingLabel(e.target.value)}
              className="rounded-xl border border-line bg-canvas px-3 py-2 text-[12px]"
            />
            <input
              type="number"
              min="1"
              placeholder="Serving weight (g)"
              value={cfServingGrams}
              onChange={(e) => setCfServingGrams(e.target.value)}
              className="rounded-xl border border-line bg-canvas px-3 py-2 text-[12px]"
            />
            <input
              required
              type="number"
              min="0"
              placeholder="Calories per 100g"
              value={cfCalories}
              onChange={(e) => setCfCalories(e.target.value)}
              className="rounded-xl border border-line bg-canvas px-3 py-2 text-[12px]"
            />
            <input
              type="number"
              min="0"
              step="0.1"
              placeholder="Protein / 100g"
              value={cfProtein}
              onChange={(e) => setCfProtein(e.target.value)}
              className="rounded-xl border border-line bg-canvas px-3 py-2 text-[12px]"
            />
            <input
              type="number"
              min="0"
              step="0.1"
              placeholder="Carbs / 100g"
              value={cfCarbs}
              onChange={(e) => setCfCarbs(e.target.value)}
              className="rounded-xl border border-line bg-canvas px-3 py-2 text-[12px]"
            />
            <input
              type="number"
              min="0"
              step="0.1"
              placeholder="Fat / 100g"
              value={cfFat}
              onChange={(e) => setCfFat(e.target.value)}
              className="rounded-xl border border-line bg-canvas px-3 py-2 text-[12px]"
            />
            <input
              type="number"
              min="0"
              step="0.1"
              placeholder="Fibre / 100g"
              value={cfFibre}
              onChange={(e) => setCfFibre(e.target.value)}
              className="rounded-xl border border-line bg-canvas px-3 py-2 text-[12px]"
            />
            <button
              type="submit"
              className="rounded-xl bg-forest px-4 py-2 text-[12px] font-semibold text-white sm:col-span-2"
            >
              Save custom food & log it
            </button>
          </div>
        </form>
      )}

      {/* MODE 1: RECIPE BUILDER */}
      {modeTab === "recipes" ? (
        <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
          <form
            onSubmit={handleSaveRecipe}
            className="rounded-[22px] border border-line bg-white p-5 shadow-soft sm:p-6"
          >
            <h2 className="text-[16px] font-semibold">Homemade recipe builder</h2>
            <p className="mt-1 text-[12px] text-muted">
              Combine ingredients to calculate exact per-serving nutrition for homemade dishes like
              jollof rice, egusi, or stews.
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <input
                required
                value={recName}
                onChange={(e) => setRecName(e.target.value)}
                placeholder="Recipe name (e.g. Low-oil Egusi)"
                className="rounded-xl border border-line bg-canvas px-3 py-2 text-[12px] sm:col-span-2"
              />
              <input
                type="number"
                min="1"
                max="30"
                value={recServings}
                onChange={(e) => setRecServings(e.target.value)}
                placeholder="Servings"
                className="rounded-xl border border-line bg-canvas px-3 py-2 text-[12px]"
              />
            </div>

            <div className="mt-4">
              <label className="mb-1 block text-[11px] font-medium text-muted">
                Add ingredients from catalogue
              </label>
              <input
                value={recSearch}
                onChange={(e) => setRecSearch(e.target.value)}
                placeholder="Search ingredients (e.g. egusi, ugu, titus fish)..."
                className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-[12px]"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {recipeSearchResults.map((food) => (
                  <button
                    key={food.id}
                    type="button"
                    onClick={() => handleAddRecipeIngredient(food)}
                    className="rounded-full border border-line bg-canvas px-2.5 py-1 text-[11px] text-ink hover:border-forest hover:text-forest"
                  >
                    + {food.name}
                  </button>
                ))}
              </div>
            </div>

            {recIngredients.length > 0 && (
              <div className="mt-4 space-y-2 rounded-2xl bg-[#F4F6F1] p-3.5">
                <p className="text-[11px] font-semibold text-forest">
                  Ingredients ({recIngredients.length})
                </p>
                {recIngredients.map((ing) => (
                  <div key={ing.id} className="flex items-center justify-between text-[12px]">
                    <span>
                      {ing.foodName} ({ing.servingLabel})
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-muted">{Math.round(ing.nutrients.calories)} kcal</span>
                      <button
                        type="button"
                        onClick={() =>
                          setRecIngredients((prev) => prev.filter((x) => x.id !== ing.id))
                        }
                        className="text-muted hover:text-[#A44A4A]"
                      >
                        <X size={13} />
                      </button>
                    </div>
                  </div>
                ))}
                <div className="mt-2 border-t border-line pt-2 text-[12px] font-semibold text-forest">
                  Per serving ({Math.max(1, parseInt(recServings, 10) || 1)} servings):{" "}
                  {recipePreview.perServing.calories} kcal · P {recipePreview.perServing.protein}g · C{" "}
                  {recipePreview.perServing.carbs}g · F {recipePreview.perServing.fat}g
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={recIngredients.length === 0}
              className="mt-4 w-full rounded-xl bg-forest py-2.5 text-[13px] font-semibold text-white disabled:opacity-40"
            >
              Save recipe
            </button>
          </form>

          <div className="rounded-[22px] border border-line bg-white p-5 shadow-soft sm:p-6">
            <h2 className="text-[16px] font-semibold">Saved recipes ({state.recipes.length})</h2>
            <div className="mt-4 space-y-3">
              {state.recipes.length === 0 ? (
                <p className="py-6 text-center text-[13px] text-muted">
                  No saved recipes yet. Build your go-to homemade meals on the left.
                </p>
              ) : (
                state.recipes.map((rec) => (
                  <div key={rec.id} className="rounded-2xl border border-line bg-canvas/50 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[14px] font-semibold">{rec.name}</p>
                        <p className="text-[11px] text-muted">
                          {rec.servingsCount} servings · {rec.perServingNutrients.calories} kcal /
                          serving (P {rec.perServingNutrients.protein}g)
                        </p>
                      </div>
                      <button
                        onClick={() => deleteRecipe(rec.id)}
                        className="text-muted hover:text-[#A44A4A]"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        addMeal({
                          mealType,
                          name: rec.name,
                          loggedAt: new Date().toISOString(),
                          localDate: selectedDate,
                          items: [
                            {
                              id: `rec_${Date.now()}`,
                              foodVersion: rec.version,
                              foodName: `${rec.name} (homemade recipe)`,
                              quantity: 1,
                              servingLabel: "1 recipe serving",
                              servingUnit: "serving",
                              gramsEquivalent: rec.cookedYieldGrams
                                ? Math.round(rec.cookedYieldGrams / rec.servingsCount)
                                : 250,
                              nutrients: rec.perServingNutrients,
                              verificationStatus: "recipe_estimate",
                            },
                          ],
                        });
                        setModeTab("diary");
                      }}
                      className="mt-3 rounded-xl bg-[#EAF0E8] px-3 py-1.5 text-[11px] font-semibold text-forest hover:bg-[#DCE7D9]"
                    >
                      Log 1 serving to {selectedDate === today ? "today" : selectedDate}
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Date Navigator & Daily Summary */}
          <div className="mb-6 grid gap-4 lg:grid-cols-[1fr_1.6fr]">
            <div className="flex items-center justify-between rounded-2xl border border-line bg-white px-4 py-3 shadow-soft">
              <button
                onClick={() => setSelectedDate((d) => shiftLocalDate(d, -1))}
                aria-label="Previous day"
                className="rounded-xl p-2 text-muted hover:bg-canvas hover:text-ink"
              >
                <ChevronLeft size={18} />
              </button>
              <div className="text-center">
                <p className="text-[13px] font-semibold text-ink">
                  {selectedDate === today ? "Today" : selectedDate}
                </p>
                <p className="text-[11px] text-muted">{formatReadableDate(selectedDate)}</p>
              </div>
              <button
                onClick={() => setSelectedDate((d) => shiftLocalDate(d, 1))}
                aria-label="Next day"
                className="rounded-xl p-2 text-muted hover:bg-canvas hover:text-ink"
              >
                <ChevronRight size={18} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-line bg-white p-4 shadow-soft sm:grid-cols-5">
              <div>
                <p className="text-[10px] text-muted">Calories</p>
                <p className="text-[16px] font-semibold text-forest">
                  {dailyTotals.calories}{" "}
                  <span className="text-[10px] font-normal text-muted">/ {activeCalorieTarget}</span>
                </p>
              </div>
              <div>
                <p className="text-[10px] text-muted">Protein</p>
                <p className="text-[16px] font-semibold">
                  {dailyTotals.protein}g{" "}
                  <span className="text-[10px] font-normal text-muted">
                    / {activeMacroTargets.protein}g
                  </span>
                </p>
              </div>
              <div>
                <p className="text-[10px] text-muted">Carbs</p>
                <p className="text-[16px] font-semibold">
                  {dailyTotals.carbs}g{" "}
                  <span className="text-[10px] font-normal text-muted">
                    / {activeMacroTargets.carbs}g
                  </span>
                </p>
              </div>
              <div>
                <p className="text-[10px] text-muted">Fat</p>
                <p className="text-[16px] font-semibold">
                  {dailyTotals.fat}g{" "}
                  <span className="text-[10px] font-normal text-muted">
                    / {activeMacroTargets.fat}g
                  </span>
                </p>
              </div>
              <div>
                <p className="text-[10px] text-muted">Fibre</p>
                <p className="text-[16px] font-semibold">
                  {dailyTotals.fibre}g{" "}
                  <span className="text-[10px] font-normal text-muted">
                    / {activeMacroTargets.fibre}g
                  </span>
                </p>
              </div>
            </div>
          </div>

          {/* Smart Natural-Language Meal Logger (PRD 8.1 & 8.4) */}
          <div className="mb-5 rounded-[22px] border border-[#D8E3D5] bg-[#F3F7F1] p-4 sm:p-5">
            <div className="flex items-center gap-2">
              <Sparkles size={15} className="text-forest" />
              <p className="text-[13px] font-semibold text-forest">
                Quick-describe your meal (confirmation required before saving)
              </p>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!nlpText.trim()) return;
                setNlpProposal(parseNaturalMealText(nlpText, allFoods));
              }}
              className="mt-2.5 flex flex-col gap-2 sm:flex-row"
            >
              <input
                value={nlpText}
                onChange={(e) => setNlpText(e.target.value)}
                placeholder='Try: "Two wraps of eba with egusi soup and grilled fish"'
                className="flex-1 rounded-xl border border-line bg-white px-3.5 py-2.5 text-[12px] outline-none focus:border-forest"
              />
              <button
                type="submit"
                className="rounded-xl bg-forest px-4 py-2.5 text-[12px] font-semibold text-white transition hover:bg-[#1B3C2E]"
              >
                Match foods
              </button>
            </form>

            {nlpProposal && (
              <div className="mt-3 rounded-2xl border border-line bg-white p-4">
                {nlpProposal.items.length === 0 ? (
                  <p className="text-[12px] text-muted">
                    Could not match a food from that description. Try using names like jollof rice,
                    eba, egusi, moi moi, chicken, or search the catalogue below.
                  </p>
                ) : (
                  <>
                    <p className="text-[11px] font-semibold text-forest">
                      Proposed match (deterministic estimate — please confirm before saving):
                    </p>
                    <div className="mt-2 space-y-1.5">
                      {nlpProposal.items.map((it) => (
                        <div
                          key={it.id}
                          className="flex items-center justify-between rounded-xl bg-canvas px-3 py-2 text-[12px]"
                        >
                          <span>
                            <strong>{it.foodName}</strong> · {it.quantity} × {it.servingLabel} (
                            {it.gramsEquivalent}g)
                          </span>
                          <span className="font-semibold text-forest">
                            {Math.round(it.nutrients.calories)} kcal
                          </span>
                        </div>
                      ))}
                    </div>
                    {nlpProposal.unmatchedClauses.length > 0 && (
                      <p className="mt-2 text-[11px] text-[#7A6228]">
                        Unmatched: {nlpProposal.unmatchedClauses.join(", ")} — you can add them
                        manually from the catalogue.
                      </p>
                    )}
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[12px] font-semibold text-ink">
                        Total:{" "}
                        {sumNutrients(nlpProposal.items.map((i) => i.nutrients)).calories} kcal
                      </span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setNlpProposal(null)}
                          className="rounded-xl border border-line px-3 py-1.5 text-[11px] font-medium text-muted"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            addMeal({
                              mealType,
                              name: nlpProposal.items.map((i) => i.foodName).slice(0, 2).join(" + "),
                              loggedAt: new Date().toISOString(),
                              localDate: selectedDate,
                              items: nlpProposal.items,
                            });
                            setNlpText("");
                            setNlpProposal(null);
                          }}
                          className="rounded-xl bg-forest px-4 py-1.5 text-[11px] font-semibold text-white"
                        >
                          Confirm & log meal
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Recent / Frequent Foods 1-Tap Strip */}
          {recentFoods.length > 0 && (
            <div className="mb-5 flex items-center gap-2 overflow-x-auto pb-1">
              <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-muted">
                <Clock size={12} /> Frequent:
              </span>
              {recentFoods.map((food) => (
                <button
                  key={food.id}
                  onClick={() => openFoodDetail(food)}
                  className="shrink-0 rounded-full border border-line bg-white px-3 py-1 text-[11px] font-medium text-ink transition hover:border-forest hover:text-forest"
                >
                  + {food.name}
                </button>
              ))}
            </div>
          )}

          {/* Main Split */}
          <div className="grid gap-6 xl:grid-cols-[1.15fr_1fr]">
            {/* Left: Food Catalogue */}
            <div className="rounded-[22px] border border-line bg-white p-5 shadow-soft">
              <h2 className="text-[16px] font-semibold">Food catalogue</h2>
              <p className="mt-0.5 text-[12px] text-muted">
                Tap a food to log immediately or combine multiple items into one plate.
              </p>

              <div className="relative mt-4">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search Nigerian & international foods..."
                  className="w-full rounded-xl border border-line bg-canvas py-2.5 pl-10 pr-4 text-[13px] outline-none focus:border-forest"
                />
              </div>

              <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
                {["All", "Nigerian", "International", "Custom", ...FOOD_CATEGORIES].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setCategoryFilter(cat)}
                    className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-medium transition ${
                      categoryFilter === cat
                        ? "bg-forest text-white"
                        : "border border-line bg-canvas text-muted hover:border-sage"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="mt-4 max-h-[540px] divide-y divide-line overflow-y-auto pr-1">
                {filteredFoods.length === 0 ? (
                  <p className="py-8 text-center text-[13px] text-muted">
                    No matching foods found. Try another term or create a custom food.
                  </p>
                ) : (
                  filteredFoods.map((food) => {
                    const defServing = food.servings[0];
                    const defCalc = calculateFoodNutrientsForServing(food, defServing, 1);
                    const isSelected = selectedFood?.id === food.id;
                    return (
                      <button
                        key={food.id}
                        type="button"
                        onClick={() => openFoodDetail(food)}
                        className={`flex w-full items-center justify-between gap-3 py-3 text-left transition ${
                          isSelected ? "rounded-xl bg-[#EFF4EC] px-3" : "px-1 hover:bg-canvas/70"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-[13px] font-semibold text-ink">{food.name}</p>
                            {verificationBadge(food.verificationStatus)}
                          </div>
                          <p className="mt-0.5 truncate text-[11px] text-muted">
                            {food.category} · {defServing.label} ({defServing.gramsEquivalent}g)
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-[13px] font-semibold text-forest">
                            {Math.round(defCalc.nutrients.calories)} kcal
                          </p>
                          <p className="text-[10px] text-muted">{food.per100g.calories} / 100g</p>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Right: Portion Logger + Multi-Item Plate + Edit Modal + Diary */}
            <div className="space-y-5">
              {/* Active Multi-Item Plate Builder */}
              {plateItems.length > 0 && (
                <form
                  onSubmit={handleSavePlate}
                  className="rounded-[22px] border-2 border-sage bg-[#F4F8F3] p-5 shadow-soft"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-[15px] font-semibold text-forest">
                      Your plate ({plateItems.length} item{plateItems.length === 1 ? "" : "s"})
                    </h3>
                    <button
                      type="button"
                      onClick={() => setPlateItems([])}
                      className="text-[11px] text-muted hover:text-ink"
                    >
                      Clear
                    </button>
                  </div>
                  <div className="mt-3 space-y-2">
                    {plateItems.map((it) => (
                      <div
                        key={it.id}
                        className="flex items-center justify-between rounded-xl bg-white px-3 py-2 text-[12px]"
                      >
                        <span>
                          {it.foodName} ({it.quantity} × {it.servingUnit})
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-forest">
                            {Math.round(it.nutrients.calories)} kcal
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setPlateItems((prev) => prev.filter((x) => x.id !== it.id))
                            }
                            className="text-muted hover:text-[#A44A4A]"
                          >
                            <X size={13} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    <input
                      value={plateName}
                      onChange={(e) => setPlateName(e.target.value)}
                      placeholder="Plate name (optional)"
                      className="rounded-xl border border-line bg-white px-3 py-2 text-[12px]"
                    />
                    <select
                      value={mealType}
                      onChange={(e) => setMealType(e.target.value as MealType)}
                      className="rounded-xl border border-line bg-white px-3 py-2 text-[12px]"
                    >
                      {MEAL_TYPES.map((m) => (
                        <option key={m.value} value={m.value}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-[12px] font-semibold text-forest">
                    <span>
                      Total: {plateTotals.calories} kcal · P {plateTotals.protein}g · C{" "}
                      {plateTotals.carbs}g · F {plateTotals.fat}g
                    </span>
                    <button
                      type="submit"
                      className="rounded-xl bg-forest px-4 py-2 text-[12px] text-white"
                    >
                      Save plate
                    </button>
                  </div>
                </form>
              )}

              {/* Selected Food Portion Logger */}
              {selectedFood && activeServing && (
                <form
                  onSubmit={handleLogSingleFood}
                  className="rounded-[22px] border-2 border-forest/25 bg-white p-5 shadow-soft"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-[17px] font-semibold text-ink">{selectedFood.name}</h3>
                        {verificationBadge(selectedFood.verificationStatus)}
                      </div>
                      <p className="mt-1 text-[12px] text-muted">{selectedFood.preparationMethod}</p>
                      <p className="mt-1 text-[11px] text-[#5B6960]">{selectedFood.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedFood(null)}
                      className="rounded-lg p-1 text-muted hover:bg-canvas"
                    >
                      <X size={16} />
                    </button>
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-[11px] font-medium text-muted">
                        Serving unit (with gram equivalent)
                      </label>
                      <select
                        value={selectedServingId}
                        onChange={(e) => setSelectedServingId(e.target.value)}
                        className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-[12px]"
                      >
                        {selectedFood.servings.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.label} — {s.gramsEquivalent}g
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-muted">
                        Quantity
                      </label>
                      <input
                        type="number"
                        step="0.25"
                        min="0.25"
                        max="20"
                        value={quantity}
                        onChange={(e) => setQuantity(e.target.value)}
                        className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-[12px]"
                      />
                    </div>
                  </div>

                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-muted">
                        Meal category
                      </label>
                      <select
                        value={mealType}
                        onChange={(e) => setMealType(e.target.value as MealType)}
                        className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-[12px]"
                      >
                        {MEAL_TYPES.map((m) => (
                          <option key={m.value} value={m.value}>
                            {m.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-muted">
                        Optional note
                      </label>
                      <input
                        value={mealNote}
                        onChange={(e) => setMealNote(e.target.value)}
                        placeholder="e.g. less oil, homemade"
                        className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-[12px]"
                      />
                    </div>
                  </div>

                  {previewCalc && (
                    <div className="mt-4 rounded-2xl bg-[#F4F6F1] p-3.5">
                      <div className="flex items-center justify-between text-[11px] text-muted">
                        <span>Estimated total ({previewCalc.gramsEquivalent}g)</span>
                        <span>Source: {selectedFood.source}</span>
                      </div>
                      <div className="mt-2 grid grid-cols-5 gap-2 text-center">
                        <div>
                          <p className="text-[15px] font-semibold text-forest">
                            {Math.round(previewCalc.nutrients.calories)}
                          </p>
                          <p className="text-[10px] text-muted">kcal</p>
                        </div>
                        <div>
                          <p className="text-[14px] font-semibold">
                            {previewCalc.nutrients.protein}g
                          </p>
                          <p className="text-[10px] text-muted">Protein</p>
                        </div>
                        <div>
                          <p className="text-[14px] font-semibold">
                            {previewCalc.nutrients.carbs}g
                          </p>
                          <p className="text-[10px] text-muted">Carbs</p>
                        </div>
                        <div>
                          <p className="text-[14px] font-semibold">{previewCalc.nutrients.fat}g</p>
                          <p className="text-[10px] text-muted">Fat</p>
                        </div>
                        <div>
                          <p className="text-[14px] font-semibold">
                            {previewCalc.nutrients.fibre}g
                          </p>
                          <p className="text-[10px] text-muted">Fibre</p>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="mt-4 grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={handleAddToPlate}
                      className="rounded-xl border border-forest py-2.5 text-[12px] font-semibold text-forest transition hover:bg-[#EFF4EC]"
                    >
                      + Add to plate
                    </button>
                    <button
                      type="submit"
                      className="rounded-xl bg-forest py-2.5 text-[12px] font-semibold text-white transition hover:bg-[#1B3C2E]"
                    >
                      Log now
                    </button>
                  </div>
                </form>
              )}

              {/* In-Place Meal Editor */}
              {editingMeal && (
                <form
                  onSubmit={handleSaveEditedMeal}
                  className="rounded-[22px] border-2 border-forest/30 bg-white p-5 shadow-soft"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-[15px] font-semibold text-forest">Edit logged meal</h3>
                    <button
                      type="button"
                      onClick={() => setEditingMeal(null)}
                      className="text-muted"
                    >
                      <X size={16} />
                    </button>
                  </div>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    <input
                      value={editingMeal.name}
                      onChange={(e) => setEditingMeal({ ...editingMeal, name: e.target.value })}
                      className="rounded-xl border border-line bg-canvas px-3 py-2 text-[12px]"
                    />
                    <select
                      value={editingMeal.mealType}
                      onChange={(e) =>
                        setEditingMeal({ ...editingMeal, mealType: e.target.value as MealType })
                      }
                      className="rounded-xl border border-line bg-canvas px-3 py-2 text-[12px]"
                    >
                      {MEAL_TYPES.map((m) => (
                        <option key={m.value} value={m.value}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="mt-3 space-y-2">
                    {editingMeal.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 rounded-xl bg-canvas px-3 py-2 text-[12px]"
                      >
                        <span className="truncate font-medium">{item.foodName}</span>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            step="0.25"
                            min="0.25"
                            value={item.quantity}
                            onChange={(e) => handleEditItemQuantity(item.id, e.target.value)}
                            className="w-16 rounded-lg border border-line bg-white px-2 py-1 text-[12px]"
                          />
                          <span className="text-[11px] text-muted">{item.servingUnit}</span>
                          <span className="w-16 text-right font-semibold text-forest">
                            {Math.round(item.nutrients.calories)} kcal
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <button
                    type="submit"
                    className="mt-4 w-full rounded-xl bg-forest py-2 text-[12px] font-semibold text-white"
                  >
                    Save changes
                  </button>
                </form>
              )}

              {/* Meal Diary for Selected Date */}
              <div className="rounded-[22px] border border-line bg-white p-5 shadow-soft">
                <div className="flex items-center justify-between">
                  <h2 className="text-[16px] font-semibold">Meal diary ({dayMeals.length})</h2>
                  <span className="text-[11px] text-muted">{selectedDate}</span>
                </div>

                {dayMeals.length === 0 ? (
                  <div className="mt-4 rounded-2xl border border-dashed border-line bg-canvas/50 p-6 text-center">
                    <Utensils size={20} className="mx-auto text-muted" />
                    <p className="mt-2 text-[13px] font-medium">No meals logged for this day</p>
                    <p className="mt-1 text-[12px] text-muted">
                      Pick any food from the catalogue to select a serving or build a plate.
                    </p>
                  </div>
                ) : (
                  <div className="mt-4 space-y-4">
                    {MEAL_TYPES.map((group) => {
                      const groupMeals = dayMeals.filter((m) => m.mealType === group.value);
                      if (groupMeals.length === 0) return null;
                      return (
                        <div key={group.value}>
                          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                            {group.label}
                          </p>
                          <div className="space-y-2">
                            {groupMeals.map((meal) => {
                              const t = sumMealNutrients(meal);
                              return (
                                <div
                                  key={meal.id}
                                  className="flex items-center justify-between gap-3 rounded-xl border border-line bg-canvas/50 px-3.5 py-2.5"
                                >
                                  <div className="min-w-0">
                                    <p className="truncate text-[13px] font-semibold">
                                      {meal.name}
                                    </p>
                                    <p className="truncate text-[11px] text-muted">
                                      {meal.items
                                        .map(
                                          (i) =>
                                            `${i.quantity} × ${i.servingLabel} (${i.gramsEquivalent}g)`
                                        )
                                        .join(" · ")}
                                    </p>
                                  </div>
                                  <div className="flex shrink-0 items-center gap-1.5">
                                    <div className="text-right">
                                      <p className="text-[12px] font-semibold text-forest">
                                        {t.calories} kcal
                                      </p>
                                      <p className="text-[10px] text-muted">
                                        P {t.protein}g · C {t.carbs}g · F {t.fat}g
                                      </p>
                                    </div>
                                    <button
                                      type="button"
                                      title="Edit meal"
                                      onClick={() => setEditingMeal(meal)}
                                      className="rounded-lg p-1.5 text-muted hover:bg-white hover:text-forest"
                                    >
                                      <Pencil size={13} />
                                    </button>
                                    <button
                                      type="button"
                                      title="Duplicate to today"
                                      onClick={() => duplicateMealToDate(meal.id, today)}
                                      className="rounded-lg p-1.5 text-muted hover:bg-white hover:text-forest"
                                    >
                                      <Copy size={13} />
                                    </button>
                                    <button
                                      type="button"
                                      title="Delete meal"
                                      onClick={() => deleteMeal(meal.id)}
                                      className="rounded-lg p-1.5 text-muted hover:bg-[#FDF0F0] hover:text-[#A44A4A]"
                                    >
                                      <Trash2 size={13} />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </AppShell>
  );
}
