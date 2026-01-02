// Standard nutrient keys used across the app
export const NUTRIENT_KEYS = [
  "calories",
  "protein",
  "fat",
  "carbs",
  "fiber",
  "sugar",
  "sodium",
  "omega3",
  "omega6",
] as const;

export type NutrientKey = (typeof NUTRIENT_KEYS)[number];

// Nutrients are stored per 100g/100ml
export type Nutrients = Partial<Record<NutrientKey, number>>;

// Labels for display
export const NUTRIENT_LABELS: Record<NutrientKey, string> = {
  calories: "Calories (kcal)",
  protein: "Protein (g)",
  fat: "Fat (g)",
  carbs: "Carbohydrates (g)",
  fiber: "Fiber (g)",
  sugar: "Sugar (g)",
  sodium: "Sodium (mg)",
  omega3: "Omega-3 (g)",
  omega6: "Omega-6 (g)",
};

// Short labels for compact display
export const NUTRIENT_SHORT_LABELS: Record<NutrientKey, string> = {
  calories: "kcal",
  protein: "Protein",
  fat: "Fat",
  carbs: "Carbs",
  fiber: "Fiber",
  sugar: "Sugar",
  sodium: "Sodium",
  omega3: "Omega-3",
  omega6: "Omega-6",
};

export function parseNutrients(json: string): Nutrients {
  try {
    return JSON.parse(json) as Nutrients;
  } catch {
    return {};
  }
}

export function serializeNutrients(nutrients: Nutrients): string {
  // Filter out zero/null/undefined values for cleaner storage
  const cleaned = Object.fromEntries(
    Object.entries(nutrients).filter(([, v]) => v !== null && v !== undefined && v !== 0)
  );
  return JSON.stringify(cleaned);
}
