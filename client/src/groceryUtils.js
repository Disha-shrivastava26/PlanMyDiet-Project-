/**
 * groceryUtils.js
 * Helpers for extracting serving-level ingredient quantities,
 * scaling by serving multiplier, and intelligent aggregation across meals.
 */

// Helper to clean dish names
export const cleanDishName = (name) => {
  if (!name) return '';
  return name
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/\s*\/\s*[a-zA-Z\s]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
};

/**
 * Categorize ingredient by its name and nature
 */
export const categorizeIngredient = (name = '') => {
  const n = name.toLowerCase();
  if (/onion|tomato|capsicum|chilli|ginger|garlic|spinach|palak|coriander|mint|methi|carrot|peas|beans|gourd|cucumber|lemon|potato|aloo|cauliflower|gobhi|cabbage|herb|salad/i.test(n)) {
    return 'Fresh Produce';
  }
  if (/paneer|milk|curd|dahi|yogurt|cheese|butter|cream|ghee/i.test(n)) {
    return 'Dairy';
  }
  if (/rice|roti|chapati|atta|flour|wheat|bread|poha|rava|suji|oats|daliya|noodles|vermicelli/i.test(n)) {
    return 'Grains & Staples';
  }
  if (/dal|dhal|lentil|chana|chole|rajma|egg|anda|chicken|fish|soya|tofu|mutton|protein|peanut|besan/i.test(n)) {
    return 'Protein & Pulses';
  }
  if (/oil|vinegar|sauce|sugar|salt|honey/i.test(n)) {
    return 'Pantry & Oils';
  }
  if (/turmeric|cumin|garam masala|coriander powder|chilli powder|cardamom|clove|cinnamon|mustard|fenugreek|hing|spice|seasoning/i.test(n)) {
    return 'Spices & Seasoning';
  }
  return 'Other Ingredients';
};

/**
 * Extracts exact 1-serving ingredient quantities from a meal object.
 * Uses real serving grams and calibrated pantry portions for 1 serving.
 */
export const extractMealIngredients = (meal, dayName = 'Day', mealId = '') => {
  if (!meal || !meal.items || !meal.items.length) return [];

  const slotFormatted = (meal.slot || 'meal').charAt(0).toUpperCase() + (meal.slot || 'meal').slice(1);
  const sourceName = `${dayName} ${slotFormatted}`;
  const ingredients = [];
  let isCookedDish = false;

  meal.items.forEach((item) => {
    const rawName = cleanDishName(item.name);
    const low = rawName.toLowerCase();

    // 1. Eggs
    if (/egg|anda|omelet|omlet/i.test(low)) {
      isCookedDish = true;
      ingredients.push({
        id: 'egg_pcs',
        name: 'Farm Fresh Eggs',
        baseQty: 2,
        unit: 'pcs',
        category: 'Protein & Pulses',
        sourceMealId: mealId,
        sourceMealName: sourceName
      });
      return;
    }

    // 2. Roti / Chapati / Phulka / Paratha
    if (/roti|chapati|phulka|paratha|parantha/i.test(low)) {
      isCookedDish = true;
      ingredients.push({
        id: 'atta_g',
        name: 'Whole Wheat Atta (Flour)',
        baseQty: item.servingGrams || 80,
        unit: 'g',
        category: 'Grains & Staples',
        sourceMealId: mealId,
        sourceMealName: sourceName
      });
      return;
    }

    // 3. Rice / Pulao / Biryani / Khichdi
    if (/khichdi|khichri/i.test(low)) {
      isCookedDish = true;
      ingredients.push({
        id: 'moong_dal_g',
        name: 'Yellow Moong Dal (Split)',
        baseQty: 40,
        unit: 'g',
        category: 'Protein & Pulses',
        sourceMealId: mealId,
        sourceMealName: sourceName
      });
      ingredients.push({
        id: 'rice_g',
        name: 'Basmati Rice',
        baseQty: 50,
        unit: 'g',
        category: 'Grains & Staples',
        sourceMealId: mealId,
        sourceMealName: sourceName
      });
      return;
    }

    if (/rice|pulao|biryani/i.test(low)) {
      isCookedDish = true;
      ingredients.push({
        id: 'rice_g',
        name: 'Basmati Rice',
        baseQty: item.servingGrams || 80,
        unit: 'g',
        category: 'Grains & Staples',
        sourceMealId: mealId,
        sourceMealName: sourceName
      });
      return;
    }

    // 4. Dal & Lentils
    if (/dal|dhal|lentil|sambar|kadhi/i.test(low)) {
      isCookedDish = true;
      ingredients.push({
        id: 'dal_raw_g',
        name: `${rawName} (Dry Lentils)`,
        baseQty: 50,
        unit: 'g',
        category: 'Protein & Pulses',
        sourceMealId: mealId,
        sourceMealName: sourceName
      });
      return;
    }

    // 5. Chole / Rajma / Chana
    if (/chole|chana/i.test(low)) {
      isCookedDish = true;
      ingredients.push({
        id: 'chana_g',
        name: 'Kabuli Chickpeas (Dry Chana)',
        baseQty: 60,
        unit: 'g',
        category: 'Protein & Pulses',
        sourceMealId: mealId,
        sourceMealName: sourceName
      });
      return;
    }
    if (/rajma/i.test(low)) {
      isCookedDish = true;
      ingredients.push({
        id: 'rajma_g',
        name: 'Red Kidney Beans (Rajma)',
        baseQty: 60,
        unit: 'g',
        category: 'Protein & Pulses',
        sourceMealId: mealId,
        sourceMealName: sourceName
      });
      return;
    }

    // 6. Paneer
    if (/paneer/i.test(low)) {
      isCookedDish = true;
      ingredients.push({
        id: 'paneer_g',
        name: 'Fresh Malai Paneer',
        baseQty: 100,
        unit: 'g',
        category: 'Dairy',
        sourceMealId: mealId,
        sourceMealName: sourceName
      });
      return;
    }

    // 7. Chicken / Meat / Fish
    if (/chicken/i.test(low)) {
      isCookedDish = true;
      ingredients.push({
        id: 'chicken_g',
        name: 'Fresh Chicken Breast',
        baseQty: 150,
        unit: 'g',
        category: 'Protein & Pulses',
        sourceMealId: mealId,
        sourceMealName: sourceName
      });
      return;
    }
    if (/fish/i.test(low)) {
      isCookedDish = true;
      ingredients.push({
        id: 'fish_g',
        name: 'Fresh Fish Fillet',
        baseQty: 150,
        unit: 'g',
        category: 'Protein & Pulses',
        sourceMealId: mealId,
        sourceMealName: sourceName
      });
      return;
    }

    // 8. Breakfast staples (Poha, Upma, Oats, Daliya)
    if (/poha/i.test(low)) {
      isCookedDish = true;
      ingredients.push({
        id: 'poha_g',
        name: 'Flattened Rice (Poha)',
        baseQty: 60,
        unit: 'g',
        category: 'Grains & Staples',
        sourceMealId: mealId,
        sourceMealName: sourceName
      });
      ingredients.push({
        id: 'peanuts_g',
        name: 'Raw Peanuts',
        baseQty: 15,
        unit: 'g',
        category: 'Protein & Pulses',
        sourceMealId: mealId,
        sourceMealName: sourceName
      });
      return;
    }
    if (/upma|rava|suji/i.test(low)) {
      isCookedDish = true;
      ingredients.push({
        id: 'rava_g',
        name: 'Semolina (Rava / Suji)',
        baseQty: 60,
        unit: 'g',
        category: 'Grains & Staples',
        sourceMealId: mealId,
        sourceMealName: sourceName
      });
      return;
    }
    if (/oat|oats/i.test(low)) {
      ingredients.push({
        id: 'oats_g',
        name: 'Rolled Oats',
        baseQty: 50,
        unit: 'g',
        category: 'Grains & Staples',
        sourceMealId: mealId,
        sourceMealName: sourceName
      });
      ingredients.push({
        id: 'milk_ml',
        name: 'Toned Milk',
        baseQty: 150,
        unit: 'ml',
        category: 'Dairy',
        sourceMealId: mealId,
        sourceMealName: sourceName
      });
      return;
    }
    if (/daliya|porridge/i.test(low)) {
      ingredients.push({
        id: 'daliya_g',
        name: 'Broken Wheat (Daliya)',
        baseQty: 50,
        unit: 'g',
        category: 'Grains & Staples',
        sourceMealId: mealId,
        sourceMealName: sourceName
      });
      return;
    }

    // 9. Dahi / Curd / Raita
    if (/curd|dahi|raita|yogurt/i.test(low)) {
      ingredients.push({
        id: 'curd_g',
        name: 'Fresh Dahi (Curd)',
        baseQty: 100,
        unit: 'g',
        category: 'Dairy',
        sourceMealId: mealId,
        sourceMealName: sourceName
      });
      return;
    }

    // 10. Salad / Raw
    if (/salad|kachumber/i.test(low)) {
      ingredients.push({
        id: 'salad_g',
        name: 'Salad Cucumber & Greens',
        baseQty: 80,
        unit: 'g',
        category: 'Fresh Produce',
        sourceMealId: mealId,
        sourceMealName: sourceName
      });
      return;
    }

    // 11. General Cooked Sabzi or Main dish
    isCookedDish = true;
    const category = categorizeIngredient(rawName);
    const normKey = rawName.toLowerCase().replace(/[^a-z0-9]/g, '_');

    ingredients.push({
      id: `${normKey}_g`,
      name: rawName,
      baseQty: item.servingGrams || 120,
      unit: 'g',
      category,
      sourceMealId: mealId,
      sourceMealName: sourceName
    });
  });

  // Add cooking essentials for cooked courses
  if (isCookedDish) {
    ingredients.push({
      id: 'red_onion_g',
      name: 'Red Onion',
      baseQty: 35,
      unit: 'g',
      category: 'Fresh Produce',
      sourceMealId: mealId,
      sourceMealName: sourceName
    });

    ingredients.push({
      id: 'fresh_tomato_g',
      name: 'Fresh Tomato',
      baseQty: 40,
      unit: 'g',
      category: 'Fresh Produce',
      sourceMealId: mealId,
      sourceMealName: sourceName
    });

    ingredients.push({
      id: 'ginger_chilli_g',
      name: 'Ginger & Green Chillies',
      baseQty: 10,
      unit: 'g',
      category: 'Fresh Produce',
      sourceMealId: mealId,
      sourceMealName: sourceName
    });

    ingredients.push({
      id: 'cooking_oil_ml',
      name: 'Cold-Pressed Cooking Oil / Ghee',
      baseQty: 10,
      unit: 'ml',
      category: 'Pantry & Oils',
      sourceMealId: mealId,
      sourceMealName: sourceName
    });

    ingredients.push({
      id: 'essential_spices_g',
      name: 'Culinary Spices (Turmeric, Cumin, Garam Masala)',
      baseQty: 5,
      unit: 'g',
      category: 'Spices & Seasoning',
      sourceMealId: mealId,
      sourceMealName: sourceName
    });

    ingredients.push({
      id: 'fresh_coriander_g',
      name: 'Fresh Coriander Herbs',
      baseQty: 10,
      unit: 'g',
      category: 'Fresh Produce',
      sourceMealId: mealId,
      sourceMealName: sourceName
    });
  }

  return ingredients;
};

/**
 * Intelligently aggregate ingredients across multiple selected meals
 * and apply the global servings multiplier.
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
        existing.baseQty += ing.baseQty;
        if (!existing.sources.includes(ing.sourceMealName)) {
          existing.sources.push(ing.sourceMealName);
        }
      } else {
        aggMap.set(key, {
          key,
          id: ing.id,
          name: ing.name,
          baseQty: ing.baseQty,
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
