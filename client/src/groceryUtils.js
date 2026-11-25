/**
 * groceryUtils.js
 * Helpers for extracting serving-level ingredient quantities,
 * scaling by serving multiplier, and intelligent aggregation across meals.
 * 
 * Powered by client/src/recipeData.js as the SINGLE SOURCE OF TRUTH.
 */

import {
  cleanDishName,
  categorizeIngredient,
  getMealRecipeData
} from './recipeData.js';

export { cleanDishName, categorizeIngredient };

/**
 * Extracts exact 1-serving ingredient quantities from a meal object.
 * Driven directly by the unified recipeData single source of truth.
 */
export const extractMealIngredients = (meal, dayName = 'Day', mealId = '') => {
  if (!meal || !meal.items || !meal.items.length) return [];
  const recipe = getMealRecipeData(meal, dayName, mealId);
  return recipe.ingredients || [];
};

/**
 * Intelligently aggregate ingredients across multiple selected meals
 * and apply the global servings multiplier.
 * 
 * Formula:
 * For 1 serving: recipe ingredient quantity * 1
 * Across multiple meals: sum(matching ingredient baseQty across selected meals)
 * Scaled: sum * servings multiplier
 */
export const aggregateGroceryIngredients = (addedMeals = [], servings = 1) => {
  if (!addedMeals || !addedMeals.length) {
    return {
      items: [],
      byCategory: {},
      totalItemsCount: 0,
      sourceMealsList: []
    };
  }

  const multiplier = Math.max(1, Number(servings) || 1);
  const aggMap = new Map();
  const sourceMealsSet = new Set();

  addedMeals.forEach((m) => {
    const mealId = m.mealId || `${m.dayIdx}-${m.slot}`;
    const dayName = m.dayName || 'Day';
    const ings = extractMealIngredients(m.meal, dayName, mealId);

    ings.forEach((ing) => {
      sourceMealsSet.add(ing.sourceMealName);
      // Key must include name and unit so incompatible units are never merged
      const key = `${ing.name.toLowerCase().trim()}___${ing.unit.toLowerCase().trim()}`;

      if (aggMap.has(key)) {
        const existing = aggMap.get(key);
        existing.baseQty += (ing.quantity ?? ing.baseQty ?? 0);
        if (!existing.sources.includes(ing.sourceMealName)) {
          existing.sources.push(ing.sourceMealName);
        }
      } else {
        const base = ing.quantity ?? ing.baseQty ?? 0;
        aggMap.set(key, {
          key,
          id: ing.id,
          name: ing.name,
          baseQty: base,
          unit: ing.unit,
          category: ing.category,
          sources: [ing.sourceMealName]
        });
      }
    });
  });

  // Calculate final displayed quantities based on servings multiplier
  const items = Array.from(aggMap.values()).map((item) => {
    const totalQty = Math.round(item.baseQty * multiplier * 10) / 10;
    return {
      ...item,
      displayQty: totalQty,
      quantityFormatted: `${totalQty} ${item.unit}`
    };
  });

  // Sort items alphabetically within categories
  items.sort((a, b) => a.name.localeCompare(b.name));

  // Group by category in canonical order
  const CATEGORY_ORDER = [
    'Fresh Produce',
    'Protein & Pulses',
    'Grains & Staples',
    'Dairy',
    'Pantry & Oils',
    'Spices & Seasoning',
    'Other Ingredients'
  ];

  const byCategory = {};
  CATEGORY_ORDER.forEach((cat) => {
    const catItems = items.filter((x) => x.category === cat);
    if (catItems.length > 0) {
      byCategory[cat] = catItems;
    }
  });

  return {
    items,
    byCategory,
    totalItemsCount: items.length,
    sourceMealsList: Array.from(sourceMealsSet)
  };
};
