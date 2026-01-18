export type NutrientUnit = 'µg' | 'mg' | 'g' | 'ml' | 'IU' | 'mol' | 'none';
export type NutrientGroup = 'energy' | 'macro' | 'mineral' | 'vitamin' | 'other';

/** EPHEMERAL config; NON DB, LIVES IN CODE ONLY */
export type NutrientMeta = {
  name: string;
  group: NutrientGroup;
  canonical_unit: NutrientUnit;
  label: string;
  shortLabel: string;
  conversion_rules: null; // future
};

// Standard nutrient metadata used across the app
export const NUTRIENT_META: Record<string, NutrientMeta> = {
  calories: {
    name: 'calories',
    group: 'energy',
    canonical_unit: 'none',
    label: 'Calories (kcal)',
    shortLabel: 'kcal',
    conversion_rules: null,
  },
  protein: {
    name: 'protein',
    group: 'macro',
    canonical_unit: 'g',
    label: 'Protein (g)',
    shortLabel: 'Protein',
    conversion_rules: null,
  },
  fat: {
    name: 'fat',
    group: 'macro',
    canonical_unit: 'g',
    label: 'Fat (g)',
    shortLabel: 'Fat',
    conversion_rules: null,
  },
  carbs: {
    name: 'carbs',
    group: 'macro',
    canonical_unit: 'g',
    label: 'Carbohydrates (g)',
    shortLabel: 'Carbs',
    conversion_rules: null,
  },
  fiber: {
    name: 'fiber',
    group: 'macro',
    canonical_unit: 'g',
    label: 'Fiber (g)',
    shortLabel: 'Fiber',
    conversion_rules: null,
  },
  sugar: {
    name: 'sugar',
    group: 'macro',
    canonical_unit: 'g',
    label: 'Sugar (g)',
    shortLabel: 'Sugar',
    conversion_rules: null,
  },
  sodium: {
    name: 'sodium',
    group: 'mineral',
    canonical_unit: 'mg',
    label: 'Sodium (mg)',
    shortLabel: 'Sodium',
    conversion_rules: null,
  },
  omega3: {
    name: 'omega3',
    group: 'macro',
    canonical_unit: 'g',
    label: 'Omega-3 (g)',
    shortLabel: 'Omega-3',
    conversion_rules: null,
  },
  omega6: {
    name: 'omega6',
    group: 'macro',
    canonical_unit: 'g',
    label: 'Omega-6 (g)',
    shortLabel: 'Omega-6',
    conversion_rules: null,
  },
};

export const NUTRIENT_KEYS = Object.keys(NUTRIENT_META) as (keyof typeof NUTRIENT_META)[];
export type NutrientKey = keyof typeof NUTRIENT_META;

// Helper to get label
export function getNutrientLabel(key: string): string {
  return NUTRIENT_META[key]?.label ?? key;
}

// Helper to get short label
export function getNutrientShortLabel(key: string): string {
  return NUTRIENT_META[key]?.shortLabel ?? key;
}
