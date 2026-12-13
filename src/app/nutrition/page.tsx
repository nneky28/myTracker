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
import {
  calculateFoodNutrientsForServing,
  calculateRecipeNutrients,
  formatReadableDate,
  shiftLocalDate,
  sumDailyMeals,
  sumMealNutrients,
  sumNutrients,
} from "@/lib/nutrition-engine";
import { parseNaturalMealText, type ParsedMealProposal } from "@/lib/natural-meal-parser";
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

const QUICK_CALORIE_PRESETS = [
  { label: "Light snack", kcal: 220, protein: 8, carbs: 26, fat: 8, fibre: 2 },
  { label: "Light meal", kcal: 380, protein: 20, carbs: 42, fat: 12, fibre: 4 },
  { label: "Medium plate", kcal: 560, protein: 28, carbs: 62, fat: 18, fibre: 5 },
  { label: "Full plate", kcal: 780, protein: 36, carbs: 85, fat: 26, fibre: 6 },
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

  // Dynamic "Log any food" modal (for foods outside the catalogue, e.g. "Rice and chicken sauce")
  const [showQuickAnyModal, setShowQuickAnyModal] = useState(false);
  const [anyFoodName, setAnyFoodName] = useState("");
  const [anyServingLabel, setAnyServingLabel] = useState("1 plate");
  const [anyCalories, setAnyCalories] = useState("560");
  const [anyProtein, setAnyProtein] = useState("28");
  const [anyCarbs, setAnyCarbs] = useState("62");
  const [anyFat, setAnyFat] = useState("18");
  const [anyFibre, setAnyFibre] = useState("4");
  const [anyMealType, setAnyMealType] = useState<MealType>("lunch");
  const [anySaveCustom, setAnySaveCustom] = useState(true);
  const [anyCategory, setAnyCategory] = useState<FoodCategory>("Rice and grains");

  // Multi-item plate builder
  const [plateItems, setPlateItems] = useState<MealItem[]>([]);
  const [plateName, setPlateName] = useState("");

  // Smart natural-language meal parser
  const [nlpText, setNlpText] = useState("");
  const [nlpProposal, setNlpProposal] = useState<ParsedMealProposal | null>(null);

  // In-place meal editing
  const [editingMeal, setEditingMeal] = useState<MealEntry | null>(null);

  // Recipe builder state
  const [recName, setRecName] = useState("");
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

  const openQuickAnyFood = (prefillName = "") => {
    setAnyFoodName(prefillName);
    setAnyServingLabel("1 plate");
    setAnyCalories("560");
    setAnyProtein("28");
    setAnyCarbs("62");
    setAnyFat("18");
    setAnyFibre("4");
    setAnyMealType(mealType);
    setShowQuickAnyModal(true);
  };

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

  const handleSaveAnyFood = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = anyFoodName.trim();
    if (!cleanName) return;

    const kcal = Math.max(0, parseFloat(anyCalories) || 0);
    const protein = Math.max(0, parseFloat(anyProtein) || 0);
    const carbs = Math.max(0, parseFloat(anyCarbs) || 0);
    const fat = Math.max(0, parseFloat(anyFat) || 0);
    const fibre = Math.max(0, parseFloat(anyFibre) || 0);
    const servingLabel = anyServingLabel.trim() || "1 serving";

    let savedFoodId: string | undefined;
    if (anySaveCustom) {
      const created = addCustomFood({
        name: cleanName,
        aliases: [],
        category: anyCategory,
        cuisine: "Custom",
        preparationMethod: "Logged by you",
        description: "Private custom meal saved from quick food log.",
        per100g: {
          calories: Math.round((kcal / 250) * 100),
          protein: Math.round((protein / 250) * 100 * 10) / 10,
          carbs: Math.round((carbs / 250) * 100 * 10) / 10,
          fat: Math.round((fat / 250) * 100 * 10) / 10,
          fibre: Math.round((fibre / 250) * 100 * 10) / 10,
        },
        servings: [
          {
            id: "cs1",
            label: servingLabel,
            unit: "serving",
            gramsEquivalent: 250,
            isDefault: true,
          },
          { id: "cs2", label: "100g", unit: "g", gramsEquivalent: 100 },
        ],
        source: "User estimate",
        verificationStatus: "user_estimate",
        confidenceLevel: "medium",
      });
      savedFoodId = created.id;
    }

    addMeal({
      mealType: anyMealType,
      name: cleanName,
      loggedAt: new Date().toISOString(),
      localDate: selectedDate,
      items: [
        {
          id: `any_${Date.now()}`,
          foodId: savedFoodId,
          foodVersion: 1,
          foodName: cleanName,
          quantity: 1,
          servingLabel,
          servingUnit: "serving",
          gramsEquivalent: 250,
          nutrients: { calories: kcal, protein, carbs, fat, fibre },
          verificationStatus: "user_estimate",
        },
      ],
    });

    setShowQuickAnyModal(false);
    setQuery("");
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
      cookingMethod: "Homemade",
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
          <BadgeCheck size={10} /> Verified
        </span>
      );
    }
    if (status === "recipe_estimate") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-[#F5F1E6] px-2 py-0.5 text-[10px] font-semibold text-[#7A6228]">
          <Info size={10} /> Estimate
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#EFEFF3] px-2 py-0.5 text-[10px] font-semibold text-[#5B5D6B]">
        Your food
      </span>
    );
  };

  return (
    <AppShell
      title="Nutrition & food diary"
      subtitle="Search Nigerian & international foods, or dynamically log any meal you ate."
      action={
        <>
          <button
            onClick={() => openQuickAnyFood(query.trim())}
            className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-3.5 py-2 text-[12px] font-semibold text-white transition hover:bg-[#1B3C2E]"
          >
            <Plus size={14} /> Log any food
          </button>
          <button
            onClick={() => setModeTab(modeTab === "diary" ? "recipes" : "diary")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-3.5 py-2 text-[12px] font-semibold text-forest transition hover:border-sage"
          >
            <ChefHat size={14} /> {modeTab === "diary" ? "Recipes" : "Back to diary"}
          </button>
        </>
      }
    >
      {/* MODE 1: RECIPE BUILDER */}
      {modeTab === "recipes" ? (
        <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
          <form
            onSubmit={handleSaveRecipe}
            className="rounded-[22px] border border-line bg-white p-5 shadow-soft"
          >
            <h2 className="text-[16px] font-semibold">Homemade recipe builder</h2>
            <p className="mt-1 text-[12px] text-muted">
              Combine ingredients to calculate exact per-serving nutrition for homemade dishes.
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <input
                required
                value={recName}
                onChange={(e) => setRecName(e.target.value)}
                placeholder="Recipe name (e.g. Chicken sauce)"
                className="rounded-xl border border-line bg-canvas px-3 py-2.5 text-[13px] sm:col-span-2"
              />
              <input
                type="number"
                min="1"
                max="30"
                value={recServings}
                onChange={(e) => setRecServings(e.target.value)}
                placeholder="Servings"
                className="rounded-xl border border-line bg-canvas px-3 py-2.5 text-[13px]"
              />
            </div>

            <div className="mt-4">
              <label className="mb-1 block text-[11px] font-medium text-muted">
                Add ingredients from catalogue
              </label>
              <input
                value={recSearch}
                onChange={(e) => setRecSearch(e.target.value)}
                placeholder="Search ingredients..."
                className="w-full rounded-xl border border-line bg-canvas px-3 py-2.5 text-[13px]"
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
                    <span className="truncate pr-2">
                      {ing.foodName} ({ing.servingLabel})
                    </span>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-muted">{Math.round(ing.nutrients.calories)} kcal</span>
                      <button
                        type="button"
                        onClick={() =>
                          setRecIngredients((prev) => prev.filter((x) => x.id !== ing.id))
                        }
                        className="text-muted hover:text-[#A44A4A]"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </div>
                ))}
                <div className="mt-2 border-t border-line pt-2 text-[12px] font-semibold text-forest">
                  Per serving ({Math.max(1, parseInt(recServings, 10) || 1)} servings):{" "}
                  {recipePreview.perServing.calories} kcal · P {recipePreview.perServing.protein}g
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={recIngredients.length === 0}
              className="mt-4 w-full rounded-xl bg-forest py-3 text-[13px] font-semibold text-white disabled:opacity-40"
            >
              Save recipe
            </button>
          </form>

          <div className="rounded-[22px] border border-line bg-white p-5 shadow-soft">
            <h2 className="text-[16px] font-semibold">Saved recipes ({state.recipes.length})</h2>
            <div className="mt-4 space-y-3">
              {state.recipes.length === 0 ? (
                <p className="py-6 text-center text-[13px] text-muted">
                  No saved recipes yet. Build your go-to homemade meals to log them in one tap.
                </p>
              ) : (
                state.recipes.map((rec) => (
                  <div key={rec.id} className="rounded-2xl border border-line bg-canvas/50 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[14px] font-semibold">{rec.name}</p>
                        <p className="text-[11px] text-muted">
                          {rec.servingsCount} servings · {rec.perServingNutrients.calories} kcal /
                          serving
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
                              gramsEquivalent: 250,
                              nutrients: rec.perServingNutrients,
                              verificationStatus: "recipe_estimate",
                            },
                          ],
                        });
                        setModeTab("diary");
                      }}
                      className="mt-3 rounded-xl bg-[#EAF0E8] px-3 py-1.5 text-[11px] font-semibold text-forest"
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
          {/* Date Navigator + Daily Totals */}
          <div className="mb-5 grid gap-3 lg:grid-cols-[1fr_1.6fr]">
            <div className="flex items-center justify-between rounded-2xl border border-line bg-white px-3 py-2.5 shadow-soft">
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

            <div className="rounded-2xl border border-line bg-white p-3.5 shadow-soft sm:p-4">
              <div className="flex items-baseline justify-between border-b border-line pb-2.5 sm:hidden">
                <span className="text-[12px] text-muted">Daily energy</span>
                <span className="text-[17px] font-semibold text-forest">
                  {dailyTotals.calories}{" "}
                  <span className="text-[11px] font-normal text-muted">
                    / {activeCalorieTarget} kcal
                  </span>
                </span>
              </div>
              <div className="mt-2.5 grid grid-cols-4 gap-2 text-center sm:mt-0 sm:grid-cols-5 sm:text-left">
                <div className="hidden sm:block">
                  <p className="text-[10px] text-muted">Calories</p>
                  <p className="text-[15px] font-semibold text-forest">
                    {dailyTotals.calories}{" "}
                    <span className="text-[10px] font-normal text-muted">/{activeCalorieTarget}</span>
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-muted">Protein</p>
                  <p className="text-[13px] font-semibold sm:text-[15px]">
                    {dailyTotals.protein}g
                    <span className="hidden text-[10px] font-normal text-muted sm:inline">
                      /{activeMacroTargets.protein}g
                    </span>
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-muted">Carbs</p>
                  <p className="text-[13px] font-semibold sm:text-[15px]">{dailyTotals.carbs}g</p>
                </div>
                <div>
                  <p className="text-[10px] text-muted">Fat</p>
                  <p className="text-[13px] font-semibold sm:text-[15px]">{dailyTotals.fat}g</p>
                </div>
                <div>
                  <p className="text-[10px] text-muted">Fibre</p>
                  <p className="text-[13px] font-semibold sm:text-[15px]">{dailyTotals.fibre}g</p>
                </div>
              </div>
            </div>
          </div>

          {/* Quick-Describe Meal Card */}
          <div className="mb-5 rounded-[22px] border border-[#D8E3D5] bg-[#F3F7F1] p-4">
            <div className="flex items-center gap-2">
              <Sparkles size={14} className="shrink-0 text-forest" />
              <p className="text-[12px] font-semibold text-forest">
                Describe what you ate (e.g. &ldquo;Rice and chicken sauce&rdquo; or &ldquo;2 wraps of eba with egusi&rdquo;)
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
                placeholder="Type your meal in plain English..."
                className="min-w-0 flex-1 rounded-xl border border-line bg-white px-3.5 py-2.5 text-[13px] outline-none focus:border-forest"
              />
              <button
                type="submit"
                className="shrink-0 rounded-xl bg-forest px-4 py-2.5 text-[12px] font-semibold text-white"
              >
                Match foods
              </button>
            </form>

            {nlpProposal && (
              <div className="mt-3 rounded-2xl border border-line bg-white p-3.5">
                {nlpProposal.items.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold text-forest">
                      Matched from catalogue (confirm before saving):
                    </p>
                    {nlpProposal.items.map((it) => (
                      <div
                        key={it.id}
                        className="flex items-center justify-between gap-2 rounded-xl bg-canvas px-3 py-2 text-[12px]"
                      >
                        <span className="min-w-0 truncate">
                          <strong>{it.foodName}</strong> · {it.quantity} × {it.servingUnit}
                        </span>
                        <span className="shrink-0 font-semibold text-forest">
                          {Math.round(it.nutrients.calories)} kcal
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {nlpProposal.unmatchedClauses.length > 0 && (
                  <div className="mt-2.5 rounded-xl bg-[#FDF8EE] p-3 text-[11px] text-[#7A5724]">
                    <p>
                      Not in catalogue:{" "}
                      <strong>{nlpProposal.unmatchedClauses.join(", ")}</strong>
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        const text = nlpText.trim();
                        setNlpProposal(null);
                        openQuickAnyFood(text);
                      }}
                      className="mt-2 inline-flex items-center gap-1 rounded-lg bg-forest px-3 py-1.5 text-[11px] font-semibold text-white"
                    >
                      <Plus size={12} /> Log &ldquo;{nlpText.trim()}&rdquo; dynamically
                    </button>
                  </div>
                )}

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  {nlpProposal.items.length > 0 ? (
                    <span className="text-[12px] font-semibold text-ink">
                      Matched total: {sumNutrients(nlpProposal.items.map((i) => i.nutrients)).calories} kcal
                    </span>
                  ) : (
                    <span className="text-[11px] text-muted">No exact catalogue match</span>
                  )}
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setNlpProposal(null)}
                      className="rounded-xl border border-line px-3 py-1.5 text-[11px] font-medium text-muted"
                    >
                      Close
                    </button>
                    {nlpProposal.items.length > 0 && (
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
                        className="rounded-xl bg-forest px-3.5 py-1.5 text-[11px] font-semibold text-white"
                      >
                        Confirm & log
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Active Multi-Item Plate (always visible at top when items added) */}
          {plateItems.length > 0 && (
            <form
              onSubmit={handleSavePlate}
              className="mb-5 rounded-[22px] border-2 border-sage bg-[#F4F8F3] p-4 shadow-soft"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-[14px] font-semibold text-forest">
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
              <div className="mt-2.5 space-y-1.5">
                {plateItems.map((it) => (
                  <div
                    key={it.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-[12px]"
                  >
                    <span className="min-w-0 truncate">
                      {it.foodName} ({it.quantity} × {it.servingUnit})
                    </span>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="font-semibold text-forest">
                        {Math.round(it.nutrients.calories)} kcal
                      </span>
                      <button
                        type="button"
                        onClick={() => setPlateItems((prev) => prev.filter((x) => x.id !== it.id))}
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
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[12px] font-semibold text-forest">
                <span>
                  Total: {plateTotals.calories} kcal · P {plateTotals.protein}g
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

          {/* Frequent Foods Strip */}
          {recentFoods.length > 0 && (
            <div className="no-scrollbar mb-4 flex items-center gap-2 overflow-x-auto pb-1">
              <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-muted">
                <Clock size={12} /> Recent:
              </span>
              {recentFoods.map((food) => (
                <button
                  key={food.id}
                  onClick={() => openFoodDetail(food)}
                  className="shrink-0 rounded-full border border-line bg-white px-3 py-1.5 text-[11px] font-medium text-ink transition hover:border-forest"
                >
                  + {food.name}
                </button>
              ))}
            </div>
          )}

          {/* Main Grid: Diary + Catalogue */}
          <div className="grid gap-5 lg:grid-cols-[1.15fr_1fr]">
            {/* Food Catalogue */}
            <div className="min-w-0 rounded-[22px] border border-line bg-white p-4 shadow-soft sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[16px] font-semibold">Food catalogue</h2>
                <button
                  type="button"
                  onClick={() => openQuickAnyFood(query.trim())}
                  className="text-[11px] font-semibold text-forest hover:underline"
                >
                  + Add unlisted food
                </button>
              </div>

              <div className="relative mt-3">
                <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search foods or type what you ate..."
                  className="w-full rounded-xl border border-line bg-canvas py-2.5 pl-10 pr-4 text-[13px] outline-none focus:border-forest"
                />
              </div>

              <div className="no-scrollbar mt-3 flex gap-1.5 overflow-x-auto pb-1">
                {["All", "Nigerian", "International", "Custom", ...FOOD_CATEGORIES].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setCategoryFilter(cat)}
                    className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-medium transition ${
                      categoryFilter === cat
                        ? "bg-forest text-white"
                        : "border border-line bg-canvas text-muted"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Dynamic "Log what you typed" banner whenever user types something */}
              {query.trim().length >= 2 && (
                <button
                  type="button"
                  onClick={() => openQuickAnyFood(query.trim())}
                  className="mt-3 flex w-full items-center justify-between gap-2 rounded-xl border border-dashed border-forest/40 bg-[#F2F6F0] px-3.5 py-2.5 text-left text-[12px] font-semibold text-forest transition hover:bg-[#E7F0E4]"
                >
                  <span className="truncate">
                    + Log &ldquo;{query.trim()}&rdquo; as a custom meal
                  </span>
                  <span className="shrink-0 text-[11px]">Tap →</span>
                </button>
              )}

              <div className="mt-3 max-h-[420px] divide-y divide-line overflow-y-auto pr-1 sm:max-h-[520px]">
                {filteredFoods.length === 0 ? (
                  <div className="py-8 text-center">
                    <p className="text-[13px] font-medium text-ink">
                      Not in the suggested list yet
                    </p>
                    <p className="mt-1 text-[12px] text-muted">
                      No problem—tap the green button above to log &ldquo;{query.trim()}&rdquo; in
                      seconds.
                    </p>
                  </div>
                ) : (
                  filteredFoods.map((food) => {
                    const defServing = food.servings[0];
                    const defCalc = calculateFoodNutrientsForServing(food, defServing, 1);
                    return (
                      <button
                        key={food.id}
                        type="button"
                        onClick={() => openFoodDetail(food)}
                        className="flex w-full items-center justify-between gap-3 py-3 text-left transition hover:bg-canvas/70"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="truncate text-[13px] font-semibold text-ink">{food.name}</p>
                            {verificationBadge(food.verificationStatus)}
                          </div>
                          <p className="mt-0.5 truncate text-[11px] text-muted">
                            {defServing.label} ({defServing.gramsEquivalent}g)
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-[13px] font-semibold text-forest">
                            {Math.round(defCalc.nutrients.calories)} kcal
                          </p>
                          <p className="text-[10px] text-muted">Tap to log</p>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Meal Diary for Selected Date */}
            <div className="min-w-0 space-y-4">
              {editingMeal && (
                <form
                  onSubmit={handleSaveEditedMeal}
                  className="rounded-[22px] border-2 border-forest/30 bg-white p-4 shadow-soft sm:p-5"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-[15px] font-semibold text-forest">Edit logged meal</h3>
                    <button type="button" onClick={() => setEditingMeal(null)} className="text-muted">
                      <X size={16} />
                    </button>
                  </div>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    <input
                      value={editingMeal.name}
                      onChange={(e) => setEditingMeal({ ...editingMeal, name: e.target.value })}
                      className="rounded-xl border border-line bg-canvas px-3 py-2 text-[13px]"
                    />
                    <select
                      value={editingMeal.mealType}
                      onChange={(e) =>
                        setEditingMeal({ ...editingMeal, mealType: e.target.value as MealType })
                      }
                      className="rounded-xl border border-line bg-canvas px-3 py-2 text-[13px]"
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
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-canvas px-3 py-2 text-[12px]"
                      >
                        <span className="min-w-0 flex-1 truncate font-medium">{item.foodName}</span>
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
                          <span className="font-semibold text-forest">
                            {Math.round(item.nutrients.calories)} kcal
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <button
                    type="submit"
                    className="mt-4 w-full rounded-xl bg-forest py-2.5 text-[13px] font-semibold text-white"
                  >
                    Save changes
                  </button>
                </form>
              )}

              <div className="rounded-[22px] border border-line bg-white p-4 shadow-soft sm:p-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-[16px] font-semibold">Meal diary ({dayMeals.length})</h2>
                  <span className="text-[11px] text-muted">{selectedDate}</span>
                </div>

                {dayMeals.length === 0 ? (
                  <div className="mt-4 rounded-2xl border border-dashed border-line bg-canvas/50 p-6 text-center">
                    <Utensils size={20} className="mx-auto text-muted" />
                    <p className="mt-2 text-[13px] font-medium">No meals logged for this day</p>
                    <p className="mt-1 text-[12px] text-muted">
                      Pick a food from the catalogue or tap &ldquo;Log any food&rdquo; to add your
                      own meal.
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
                                  className="rounded-xl border border-line bg-canvas/50 px-3.5 py-3"
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0 flex-1">
                                      <p className="truncate text-[13px] font-semibold text-ink">
                                        {meal.name}
                                      </p>
                                      <p className="mt-0.5 truncate text-[11px] text-muted">
                                        {meal.items
                                          .map((i) => `${i.quantity} × ${i.servingLabel}`)
                                          .join(" · ")}
                                      </p>
                                    </div>
                                    <p className="shrink-0 text-[13px] font-semibold text-forest">
                                      {t.calories} kcal
                                    </p>
                                  </div>
                                  <div className="mt-2 flex items-center justify-between border-t border-line/70 pt-2">
                                    <span className="text-[10px] text-muted">
                                      P {t.protein}g · C {t.carbs}g · F {t.fat}g
                                    </span>
                                    <div className="flex items-center gap-1">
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

      {/* MOBILE-FRIENDLY BOTTOM SHEET / MODAL: SELECTED CATALOGUE FOOD */}
      {selectedFood && activeServing && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4">
          <form
            onSubmit={handleLogSingleFood}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-[28px] bg-white p-5 shadow-2xl sm:rounded-[26px] sm:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-[18px] font-semibold text-ink">{selectedFood.name}</h3>
                  {verificationBadge(selectedFood.verificationStatus)}
                </div>
                <p className="mt-1 text-[12px] text-muted">{selectedFood.preparationMethod}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedFood(null)}
                className="rounded-full bg-canvas p-2 text-muted hover:text-ink"
              >
                <X size={16} />
              </button>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[11px] font-medium text-muted">
                  Serving unit
                </label>
                <select
                  value={selectedServingId}
                  onChange={(e) => setSelectedServingId(e.target.value)}
                  className="w-full rounded-xl border border-line bg-canvas px-3 py-2.5 text-[13px]"
                >
                  {selectedFood.servings.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label} — {s.gramsEquivalent}g
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-muted">Quantity</label>
                <input
                  type="number"
                  step="0.25"
                  min="0.25"
                  max="20"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full rounded-xl border border-line bg-canvas px-3 py-2.5 text-[13px]"
                />
              </div>
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-muted">Meal</label>
                <select
                  value={mealType}
                  onChange={(e) => setMealType(e.target.value as MealType)}
                  className="w-full rounded-xl border border-line bg-canvas px-3 py-2.5 text-[13px]"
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
                  Note (optional)
                </label>
                <input
                  value={mealNote}
                  onChange={(e) => setMealNote(e.target.value)}
                  placeholder="e.g. less oil"
                  className="w-full rounded-xl border border-line bg-canvas px-3 py-2.5 text-[13px]"
                />
              </div>
            </div>

            {previewCalc && (
              <div className="mt-4 rounded-2xl bg-[#F4F6F1] p-3.5">
                <p className="text-[11px] text-muted">
                  Estimated total ({previewCalc.gramsEquivalent}g)
                </p>
                <div className="mt-2 grid grid-cols-5 gap-1.5 text-center">
                  <div>
                    <p className="text-[15px] font-semibold text-forest">
                      {Math.round(previewCalc.nutrients.calories)}
                    </p>
                    <p className="text-[10px] text-muted">kcal</p>
                  </div>
                  <div>
                    <p className="text-[14px] font-semibold">{previewCalc.nutrients.protein}g</p>
                    <p className="text-[10px] text-muted">Prot</p>
                  </div>
                  <div>
                    <p className="text-[14px] font-semibold">{previewCalc.nutrients.carbs}g</p>
                    <p className="text-[10px] text-muted">Carbs</p>
                  </div>
                  <div>
                    <p className="text-[14px] font-semibold">{previewCalc.nutrients.fat}g</p>
                    <p className="text-[10px] text-muted">Fat</p>
                  </div>
                  <div>
                    <p className="text-[14px] font-semibold">{previewCalc.nutrients.fibre}g</p>
                    <p className="text-[10px] text-muted">Fibre</p>
                  </div>
                </div>
              </div>
            )}

            <div className="mt-5 grid grid-cols-2 gap-2.5 pb-2">
              <button
                type="button"
                onClick={handleAddToPlate}
                className="rounded-xl border border-forest py-3 text-[13px] font-semibold text-forest"
              >
                + Add to plate
              </button>
              <button
                type="submit"
                className="rounded-xl bg-forest py-3 text-[13px] font-semibold text-white"
              >
                Log now
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MOBILE-FRIENDLY BOTTOM SHEET / MODAL: LOG ANY FOOD DYNAMICALLY */}
      {showQuickAnyModal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4">
          <form
            onSubmit={handleSaveAnyFood}
            className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-[28px] bg-white p-5 shadow-2xl sm:rounded-[26px] sm:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-[18px] font-semibold text-ink">Log any food or meal</h3>
                <p className="mt-0.5 text-[12px] text-muted">
                  Type anything you ate—even if it isn&apos;t in the suggested catalogue.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowQuickAnyModal(false)}
                className="rounded-full bg-canvas p-2 text-muted hover:text-ink"
              >
                <X size={16} />
              </button>
            </div>

            <div className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-ink">
                  What did you eat?
                </label>
                <input
                  required
                  autoFocus
                  value={anyFoodName}
                  onChange={(e) => setAnyFoodName(e.target.value)}
                  placeholder="e.g. Rice and chicken sauce"
                  className="w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-[14px] outline-none focus:border-forest focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-muted">Meal</label>
                  <select
                    value={anyMealType}
                    onChange={(e) => setAnyMealType(e.target.value as MealType)}
                    className="w-full rounded-xl border border-line bg-canvas px-3 py-2.5 text-[13px]"
                  >
                    {MEAL_TYPES.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-muted">Portion</label>
                  <input
                    value={anyServingLabel}
                    onChange={(e) => setAnyServingLabel(e.target.value)}
                    placeholder="e.g. 1 plate, 1 bowl"
                    className="w-full rounded-xl border border-line bg-canvas px-3 py-2.5 text-[13px]"
                  />
                </div>
              </div>

              {/* 1-Tap Portion Estimate Presets */}
              <div>
                <label className="mb-1.5 block text-[11px] font-medium text-muted">
                  Not sure of exact calories? Pick a quick estimate (editable below):
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {QUICK_CALORIE_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setAnyCalories(String(preset.kcal));
                        setAnyProtein(String(preset.protein));
                        setAnyCarbs(String(preset.carbs));
                        setAnyFat(String(preset.fat));
                        setAnyFibre(String(preset.fibre));
                      }}
                      className={`rounded-xl border px-3 py-2 text-left text-[11px] transition ${
                        anyCalories === String(preset.kcal)
                          ? "border-forest bg-[#EFF4EC] font-semibold text-forest"
                          : "border-line bg-canvas text-ink"
                      }`}
                    >
                      <p className="font-semibold">{preset.label}</p>
                      <p className="text-[10px] text-muted">~{preset.kcal} kcal</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-[10px] font-medium text-muted">Calories</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={anyCalories}
                    onChange={(e) => setAnyCalories(e.target.value)}
                    className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-[13px] font-semibold text-forest"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-medium text-muted">Protein (g)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={anyProtein}
                    onChange={(e) => setAnyProtein(e.target.value)}
                    className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-[13px]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-medium text-muted">Carbs (g)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={anyCarbs}
                    onChange={(e) => setAnyCarbs(e.target.value)}
                    className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-[13px]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-medium text-muted">Fat (g)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={anyFat}
                    onChange={(e) => setAnyFat(e.target.value)}
                    className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-[13px]"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2.5 rounded-xl bg-canvas px-3 py-2.5 text-[12px]">
                <input
                  type="checkbox"
                  checked={anySaveCustom}
                  onChange={(e) => setAnySaveCustom(e.target.checked)}
                  className="h-4 w-4 accent-forest"
                />
                <span>Also save to my custom foods for 1-tap logging next time</span>
              </label>

              {anySaveCustom && (
                <select
                  value={anyCategory}
                  onChange={(e) => setAnyCategory(e.target.value as FoodCategory)}
                  className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-[12px]"
                >
                  {FOOD_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      Category: {c}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <button
              type="submit"
              className="mt-5 w-full rounded-xl bg-forest py-3 text-[13px] font-semibold text-white transition hover:bg-[#1B3C2E]"
            >
              Log meal to {selectedDate === today ? "today's" : selectedDate} diary
            </button>
          </form>
        </div>
      )}
    </AppShell>
  );
}
