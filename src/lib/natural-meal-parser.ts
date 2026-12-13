import type { FoodRecord, MealItem } from "../types/wellness.ts";
import {
  calculateFoodNutrients,
  calculateFoodNutrientsForServing,
} from "./nutrition-engine.ts";

const WORD_NUMBERS: Record<string, number> = {
  half: 0.5,
  quarter: 0.25,
  a: 1,
  an: 1,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
};

const UNIT_KEYWORDS = [
  "serving spoon",
  "serving spoons",
  "wraps",
  "wrap",
  "ladles",
  "ladle",
  "bowls",
  "bowl",
  "plates",
  "plate",
  "cups",
  "cup",
  "pieces",
  "piece",
  "slices",
  "slice",
  "spoons",
  "spoon",
  "balls",
  "ball",
  "handful",
  "handfuls",
];

export interface ParsedMealProposal {
  items: MealItem[];
  unmatchedClauses: string[];
}

/**
 * Deterministic natural-language meal parser (PRD Section 8.1 & 8.4).
 * Identifies candidate foods & portions from everyday descriptions like:
 * "I ate two wraps of eba with egusi soup and grilled fish"
 * Never saves automatically — always returns a proposal for explicit user confirmation.
 */
export function parseNaturalMealText(
  input: string,
  catalogue: FoodRecord[]
): ParsedMealProposal {
  const cleaned = input
    .toLowerCase()
    .replace(/^(i\s+(ate|had|just\s+ate|just\s+had|drank)\s+)/i, "")
    .replace(/\b(for\s+(breakfast|lunch|dinner|snack))\b/gi, "")
    .trim();

  if (!cleaned) return { items: [], unmatchedClauses: [] };

  const clauses = cleaned
    .split(/\s*(?:,|\+|&|\bwith\b|\band\b)\s*/i)
    .map((c) => c.trim())
    .filter(Boolean);

  const items: MealItem[] = [];
  const unmatchedClauses: string[] = [];

  for (const clause of clauses) {
    // Check explicit gram/ml entry like "200g jollof rice" or "jollof rice 200g"
    const gramMatch = clause.match(/(\d+(?:\.\d+)?)\s*(g|grams?|ml)\b/i);
    let explicitGrams: number | null = null;
    if (gramMatch) {
      explicitGrams = parseFloat(gramMatch[1]);
    }

    // Extract quantity (numeric or word)
    let quantity = 1;
    const numMatch = clause.match(/\b(\d+(?:\.\d+)?)\b/);
    if (!explicitGrams && numMatch) {
      quantity = Math.max(0.25, Math.min(20, parseFloat(numMatch[1])));
    } else if (!explicitGrams) {
      for (const [word, val] of Object.entries(WORD_NUMBERS)) {
        if (new RegExp(`\\b${word}\\b`, "i").test(clause)) {
          quantity = val;
          break;
        }
      }
    }

    // Extract unit hint
    let unitHint: string | null = null;
    for (const u of UNIT_KEYWORDS) {
      if (new RegExp(`\\b${u}\\b`, "i").test(clause)) {
        unitHint = u.replace(/s$/, "");
        break;
      }
    }

    // Score every food in the catalogue
    let bestFood: FoodRecord | null = null;
    let bestScore = 0;

    for (const food of catalogue) {
      const terms = [food.name.toLowerCase(), ...food.aliases.map((a) => a.toLowerCase())];
      for (const term of terms) {
        if (term.length < 3) continue;
        if (clause.includes(term)) {
          const score = term.length + (term === food.name.toLowerCase() ? 5 : 2);
          if (score > bestScore) {
            bestScore = score;
            bestFood = food;
          }
        } else {
          // Token overlap fallback for partial phrases (e.g. "two wraps of eba", "grilled fish")
          const tokens = term.split(/[\s/()]+/).filter((t) => t.length >= 3);
          const matchedTokens = tokens.filter((t) => new RegExp(`\\b${t}\\b`).test(clause));
          if (matchedTokens.length > 0) {
            const score = matchedTokens.join(" ").length;
            if (score > bestScore && score >= 3) {
              bestScore = score;
              bestFood = food;
            }
          }
        }
      }
    }

    if (!bestFood) {
      unmatchedClauses.push(clause);
      continue;
    }

    if (explicitGrams && explicitGrams > 0) {
      const nutrients = calculateFoodNutrients(bestFood.per100g, explicitGrams);
      items.push({
        id: `nlp_${Date.now()}_${items.length}`,
        foodId: bestFood.id,
        foodVersion: bestFood.version,
        foodName: bestFood.name,
        quantity: 1,
        servingLabel: `${explicitGrams}g`,
        servingUnit: "g",
        gramsEquivalent: explicitGrams,
        nutrients,
        verificationStatus: bestFood.verificationStatus,
      });
    } else {
      const matchedServing =
        (unitHint &&
          bestFood.servings.find(
            (s) =>
              s.unit.toLowerCase().includes(unitHint!) || s.label.toLowerCase().includes(unitHint!)
          )) ||
        bestFood.servings.find((s) => s.isDefault) ||
        bestFood.servings[0];

      const calc = calculateFoodNutrientsForServing(bestFood, matchedServing, quantity);
      items.push({
        id: `nlp_${Date.now()}_${items.length}`,
        foodId: bestFood.id,
        foodVersion: bestFood.version,
        foodName: bestFood.name,
        quantity,
        servingLabel: matchedServing.label,
        servingUnit: matchedServing.unit,
        gramsEquivalent: calc.gramsEquivalent,
        nutrients: calc.nutrients,
        verificationStatus: bestFood.verificationStatus,
      });
    }
  }

  return { items, unmatchedClauses };
}
