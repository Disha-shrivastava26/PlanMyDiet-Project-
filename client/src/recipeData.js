/**
 * recipeData.js
 * Single source of truth for structured recipe ingredient data and
 * beginner-friendly, student-level preparation steps.
 * 
 * Rules:
 * - Simple, direct, action-oriented instructions (no pretentious culinary jargon).
 * - Exact 1-serving ingredient quantities and units.
 * - Drives both the Recipe Page (Ingredients & Steps) and the Grocery List.
 */

// Helper to clean and normalize dish names
export const cleanDishName = (name) => {
  if (!name) return '';
  return name
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/\s*\/\s*[a-zA-Z\s]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
};

/**
 * Standard ingredient categories matching grocery pantry grouping
 */
export const CATEGORIES = {
  PRODUCE: 'Fresh Produce',
  DAIRY: 'Dairy',
  GRAINS: 'Grains & Staples',
  PROTEIN: 'Protein & Pulses',
  PANTRY: 'Pantry & Oils',
  SPICES: 'Spices & Seasoning'
};

/**
 * Categorize ingredient by its name and nature
 */
export const categorizeIngredient = (name = '') => {
  const n = name.toLowerCase();
  if (/onion|tomato|capsicum|chilli|ginger|garlic|spinach|palak|coriander|mint|methi|carrot|peas|beans|gourd|cucumber|lemon|potato|aloo|cauliflower|gobhi|cabbage|herb|salad/i.test(n)) {
    return CATEGORIES.PRODUCE;
  }
  if (/paneer|milk|curd|dahi|yogurt|cheese|butter|cream|ghee/i.test(n)) {
    return CATEGORIES.DAIRY;
  }
  if (/rice|roti|chapati|atta|flour|wheat|bread|poha|rava|suji|oats|daliya|noodles|vermicelli/i.test(n)) {
    return CATEGORIES.GRAINS;
  }
  if (/dal|dhal|lentil|chana|chole|rajma|egg|anda|chicken|fish|soya|tofu|mutton|protein|peanut|besan/i.test(n)) {
    return CATEGORIES.PROTEIN;
  }
  if (/oil|vinegar|sauce|sugar|salt|honey/i.test(n)) {
    return CATEGORIES.PANTRY;
  }
  if (/turmeric|cumin|garam masala|coriander powder|chilli powder|cardamom|clove|cinnamon|mustard|fenugreek|hing|spice|seasoning/i.test(n)) {
    return CATEGORIES.SPICES;
  }
  return 'Other Ingredients';
};

/**
 * Identify the culinary category of an individual dish
 */
export function identifyDishCategory(dishName = '') {
  const n = (dishName || '').toLowerCase();

  if (/roti|chapati|phulka|paratha|parantha|naan|poori|puri|bhatura|kulcha/i.test(n)) {
    return 'bread';
  }
  if (/khichdi|khichri/i.test(n)) {
    return 'khichdi';
  }
  if (/biryani|pulao/i.test(n)) {
    return 'pulao';
  }
  if (/rice|chawal/i.test(n)) {
    return 'rice';
  }
  if (/dal|dhal|lentil|sambar|kadhi/i.test(n)) {
    return 'dal';
  }
  if (/paneer/i.test(n)) {
    return 'paneer';
  }
  if (/chole|chana|rajma|lobia/i.test(n)) {
    return 'legume';
  }
  if (/egg|anda|omelet|omlet/i.test(n)) {
    return 'egg';
  }
  if (/chicken/i.test(n)) {
    return 'chicken';
  }
  if (/fish/i.test(n)) {
    return 'fish';
  }
  if (/poha/i.test(n)) {
    return 'poha';
  }
  if (/upma|rava|suji/i.test(n)) {
    return 'upma';
  }
  if (/oat|oats/i.test(n)) {
    return 'oats';
  }
  if (/daliya|porridge/i.test(n)) {
    return 'daliya';
  }
  if (/idli|dosa|uttapam/i.test(n)) {
    return 'south_breakfast';
  }
  if (/sandwich|toast/i.test(n)) {
    return 'sandwich';
  }
  if (/raita/i.test(n)) {
    return 'raita';
  }
  if (/salad|kachumber/i.test(n)) {
    return 'salad';
  }
  if (/curd|dahi|yogurt/i.test(n)) {
    return 'curd';
  }
  if (/sabzi|subji|bhindi|aloo|gobhi|gobi|matar|palak|methi|baingan|gourd|lauki|karela/i.test(n)) {
    return 'sabzi';
  }
  return 'general_curry';
}

/**
 * Returns structured 1-serving ingredient data for an individual dish.
 */
export function getDishIngredients(rawDishName, role = 'main', servingGrams = 100) {
  const name = cleanDishName(rawDishName);
  const category = identifyDishCategory(name);
  const ings = [];

  switch (category) {
    case 'bread':
      ings.push({
        id: 'whole_wheat_atta',
        name: 'Whole Wheat Atta (Flour)',
        quantity: servingGrams || 80,
        unit: 'g',
        category: CATEGORIES.GRAINS
      });
      break;

    case 'rice':
      ings.push({
        id: 'basmati_rice',
        name: 'Basmati Rice',
        quantity: servingGrams || 80,
        unit: 'g',
        category: CATEGORIES.GRAINS
      });
      break;

    case 'khichdi':
      ings.push({
        id: 'basmati_rice',
        name: 'Basmati Rice',
        quantity: 50,
        unit: 'g',
        category: CATEGORIES.GRAINS
      });
      ings.push({
        id: 'yellow_moong_dal',
        name: 'Yellow Moong Dal (Split)',
        quantity: 40,
        unit: 'g',
        category: CATEGORIES.PROTEIN
      });
      ings.push({
        id: 'cooking_oil',
        name: 'Cooking Oil / Ghee',
        quantity: 10,
        unit: 'ml',
        category: CATEGORIES.PANTRY
      });
      ings.push({
        id: 'cumin_turmeric',
        name: 'Cumin Seeds & Turmeric',
        quantity: 4,
        unit: 'g',
        category: CATEGORIES.SPICES
      });
      break;

    case 'pulao':
      ings.push({
        id: 'basmati_rice',
        name: 'Basmati Rice',
        quantity: 70,
        unit: 'g',
        category: CATEGORIES.GRAINS
      });
      ings.push({
        id: 'mixed_veggies',
        name: 'Mixed Vegetables (Carrot, Peas, Beans)',
        quantity: 50,
        unit: 'g',
        category: CATEGORIES.PRODUCE
      });
      ings.push({
        id: 'cooking_oil',
        name: 'Cooking Oil / Ghee',
        quantity: 10,
        unit: 'ml',
        category: CATEGORIES.PANTRY
      });
      ings.push({
        id: 'whole_spices',
        name: 'Cumin & Whole Spices',
        quantity: 4,
        unit: 'g',
        category: CATEGORIES.SPICES
      });
      break;

    case 'dal':
      ings.push({
        id: 'dry_lentils',
        name: `${name} (Dry Lentils)`,
        quantity: 50,
        unit: 'g',
        category: CATEGORIES.PROTEIN
      });
      ings.push({
        id: 'red_onion',
        name: 'Red Onion',
        quantity: 35,
        unit: 'g',
        category: CATEGORIES.PRODUCE
      });
      ings.push({
        id: 'fresh_tomato',
        name: 'Fresh Tomato',
        quantity: 40,
        unit: 'g',
        category: CATEGORIES.PRODUCE
      });
      ings.push({
        id: 'ginger_chilli',
        name: 'Ginger & Green Chillies',
        quantity: 10,
        unit: 'g',
        category: CATEGORIES.PRODUCE
      });
      ings.push({
        id: 'cooking_oil',
        name: 'Cooking Oil / Ghee',
        quantity: 10,
        unit: 'ml',
        category: CATEGORIES.PANTRY
      });
      ings.push({
        id: 'basic_spices',
        name: 'Cumin, Turmeric & Chilli Powder',
        quantity: 5,
        unit: 'g',
        category: CATEGORIES.SPICES
      });
      ings.push({
        id: 'fresh_coriander',
        name: 'Fresh Coriander',
        quantity: 10,
        unit: 'g',
        category: CATEGORIES.PRODUCE
      });
      break;

    case 'paneer':
      ings.push({
        id: 'fresh_paneer',
        name: 'Fresh Paneer',
        quantity: 100,
        unit: 'g',
        category: CATEGORIES.DAIRY
      });
      ings.push({
        id: 'red_onion',
        name: 'Red Onion',
        quantity: 35,
        unit: 'g',
        category: CATEGORIES.PRODUCE
      });
      ings.push({
        id: 'fresh_tomato',
        name: 'Fresh Tomato',
        quantity: 40,
        unit: 'g',
        category: CATEGORIES.PRODUCE
      });
      ings.push({
        id: 'ginger_chilli',
        name: 'Ginger & Green Chillies',
        quantity: 10,
        unit: 'g',
        category: CATEGORIES.PRODUCE
      });
      ings.push({
        id: 'cooking_oil',
        name: 'Cooking Oil / Ghee',
        quantity: 10,
        unit: 'ml',
        category: CATEGORIES.PANTRY
      });
      ings.push({
        id: 'basic_spices',
        name: 'Garam Masala, Turmeric & Salt',
        quantity: 5,
        unit: 'g',
        category: CATEGORIES.SPICES
      });
      break;

    case 'legume':
      ings.push({
        id: 'raw_chana_rajma',
        name: `${name} (Dry Raw Pulse)`,
        quantity: 60,
        unit: 'g',
        category: CATEGORIES.PROTEIN
      });
      ings.push({
        id: 'red_onion',
        name: 'Red Onion',
        quantity: 35,
        unit: 'g',
        category: CATEGORIES.PRODUCE
      });
      ings.push({
        id: 'fresh_tomato',
        name: 'Fresh Tomato',
        quantity: 40,
        unit: 'g',
        category: CATEGORIES.PRODUCE
      });
      ings.push({
        id: 'ginger_chilli',
        name: 'Ginger & Green Chillies',
        quantity: 10,
        unit: 'g',
        category: CATEGORIES.PRODUCE
      });
      ings.push({
        id: 'cooking_oil',
        name: 'Cooking Oil / Ghee',
        quantity: 10,
        unit: 'ml',
        category: CATEGORIES.PANTRY
      });
      ings.push({
        id: 'basic_spices',
        name: 'Chole/Garam Masala & Turmeric',
        quantity: 5,
        unit: 'g',
        category: CATEGORIES.SPICES
      });
      break;

    case 'egg':
      ings.push({
        id: 'farm_eggs',
        name: 'Eggs',
        quantity: 2,
        unit: 'pcs',
        category: CATEGORIES.PROTEIN
      });
      ings.push({
        id: 'red_onion',
        name: 'Red Onion',
        quantity: 30,
        unit: 'g',
        category: CATEGORIES.PRODUCE
      });
      ings.push({
        id: 'fresh_tomato',
        name: 'Fresh Tomato',
        quantity: 30,
        unit: 'g',
        category: CATEGORIES.PRODUCE
      });
      ings.push({
        id: 'cooking_oil',
        name: 'Cooking Oil',
        quantity: 10,
        unit: 'ml',
        category: CATEGORIES.PANTRY
      });
      ings.push({
        id: 'basic_spices',
        name: 'Salt, Turmeric & Black Pepper',
        quantity: 3,
        unit: 'g',
        category: CATEGORIES.SPICES
      });
      break;

    case 'chicken':
      ings.push({
        id: 'chicken_meat',
        name: 'Chicken Breast / Pieces',
        quantity: 140,
        unit: 'g',
        category: CATEGORIES.PROTEIN
      });
      ings.push({
        id: 'red_onion',
        name: 'Red Onion',
        quantity: 35,
        unit: 'g',
        category: CATEGORIES.PRODUCE
      });
      ings.push({
        id: 'fresh_tomato',
        name: 'Fresh Tomato',
        quantity: 40,
        unit: 'g',
        category: CATEGORIES.PRODUCE
      });
      ings.push({
        id: 'cooking_oil',
        name: 'Cooking Oil',
        quantity: 10,
        unit: 'ml',
        category: CATEGORIES.PANTRY
      });
      ings.push({
        id: 'basic_spices',
        name: 'Chicken Curry Masala & Turmeric',
        quantity: 5,
        unit: 'g',
        category: CATEGORIES.SPICES
      });
      break;

    case 'fish':
      ings.push({
        id: 'fish_fillet',
        name: 'Fish Fillet',
        quantity: 140,
        unit: 'g',
        category: CATEGORIES.PROTEIN
      });
      ings.push({
        id: 'fresh_tomato',
        name: 'Fresh Tomato',
        quantity: 35,
        unit: 'g',
        category: CATEGORIES.PRODUCE
      });
      ings.push({
        id: 'cooking_oil',
        name: 'Mustard / Cooking Oil',
        quantity: 10,
        unit: 'ml',
        category: CATEGORIES.PANTRY
      });
      ings.push({
        id: 'basic_spices',
        name: 'Turmeric, Mustard Seeds & Chilli',
        quantity: 4,
        unit: 'g',
        category: CATEGORIES.SPICES
      });
      break;

    case 'poha':
      ings.push({
        id: 'poha_flattened_rice',
        name: 'Flattened Rice (Poha)',
        quantity: 60,
        unit: 'g',
        category: CATEGORIES.GRAINS
      });
      ings.push({
        id: 'peanuts',
        name: 'Raw Peanuts',
        quantity: 15,
        unit: 'g',
        category: CATEGORIES.PROTEIN
      });
      ings.push({
        id: 'red_onion',
        name: 'Red Onion',
        quantity: 30,
        unit: 'g',
        category: CATEGORIES.PRODUCE
      });
      ings.push({
        id: 'cooking_oil',
        name: 'Cooking Oil',
        quantity: 10,
        unit: 'ml',
        category: CATEGORIES.PANTRY
      });
      ings.push({
        id: 'mustard_turmeric',
        name: 'Mustard Seeds & Turmeric',
        quantity: 3,
        unit: 'g',
        category: CATEGORIES.SPICES
      });
      ings.push({
        id: 'fresh_coriander',
        name: 'Fresh Coriander & Lemon',
        quantity: 10,
        unit: 'g',
        category: CATEGORIES.PRODUCE
      });
      break;

    case 'upma':
      ings.push({
        id: 'rava_semolina',
        name: 'Semolina (Rava / Suji)',
        quantity: 60,
        unit: 'g',
        category: CATEGORIES.GRAINS
      });
      ings.push({
        id: 'red_onion',
        name: 'Red Onion',
        quantity: 30,
        unit: 'g',
        category: CATEGORIES.PRODUCE
      });
      ings.push({
        id: 'cooking_oil',
        name: 'Cooking Oil / Ghee',
        quantity: 10,
        unit: 'ml',
        category: CATEGORIES.PANTRY
      });
      ings.push({
        id: 'mustard_curry_leaves',
        name: 'Mustard Seeds & Green Chillies',
        quantity: 3,
        unit: 'g',
        category: CATEGORIES.SPICES
      });
      break;

    case 'oats':
      ings.push({
        id: 'rolled_oats',
        name: 'Rolled Oats',
        quantity: 50,
        unit: 'g',
        category: CATEGORIES.GRAINS
      });
      ings.push({
        id: 'toned_milk',
        name: 'Toned Milk',
        quantity: 150,
        unit: 'ml',
        category: CATEGORIES.DAIRY
      });
      break;

    case 'daliya':
      ings.push({
        id: 'broken_wheat',
        name: 'Broken Wheat (Daliya)',
        quantity: 50,
        unit: 'g',
        category: CATEGORIES.GRAINS
      });
      ings.push({
        id: 'mixed_veggies',
        name: 'Mixed Chopped Vegetables',
        quantity: 40,
        unit: 'g',
        category: CATEGORIES.PRODUCE
      });
      ings.push({
        id: 'cooking_oil',
        name: 'Cooking Oil',
        quantity: 5,
        unit: 'ml',
        category: CATEGORIES.PANTRY
      });
      break;

    case 'south_breakfast':
      ings.push({
        id: 'idli_dosa_batter',
        name: 'Fresh Idli / Dosa Batter',
        quantity: 120,
        unit: 'g',
        category: CATEGORIES.GRAINS
      });
      ings.push({
        id: 'cooking_oil',
        name: 'Cooking Oil',
        quantity: 5,
        unit: 'ml',
        category: CATEGORIES.PANTRY
      });
      break;

    case 'sandwich':
      ings.push({
        id: 'bread_slices',
        name: 'Bread Slices',
        quantity: 2,
        unit: 'pcs',
        category: CATEGORIES.GRAINS
      });
      ings.push({
        id: 'sandwich_filling',
        name: `${name} Filling (Cheese/Veggies)`,
        quantity: 50,
        unit: 'g',
        category: CATEGORIES.PRODUCE
      });
      ings.push({
        id: 'butter',
        name: 'Butter / Spread',
        quantity: 5,
        unit: 'g',
        category: CATEGORIES.DAIRY
      });
      break;

    case 'salad':
      ings.push({
        id: 'salad_greens',
        name: 'Cucumber & Salad Greens',
        quantity: 80,
        unit: 'g',
        category: CATEGORIES.PRODUCE
      });
      ings.push({
        id: 'lemon_salt',
        name: 'Fresh Lemon & Pinch of Salt',
        quantity: 5,
        unit: 'g',
        category: CATEGORIES.PRODUCE
      });
      break;

    case 'raita':
    case 'curd':
      ings.push({
        id: 'fresh_curd',
        name: 'Fresh Dahi (Curd)',
        quantity: 100,
        unit: 'g',
        category: CATEGORIES.DAIRY
      });
      ings.push({
        id: 'roasted_cumin',
        name: 'Roasted Cumin & Black Salt',
        quantity: 2,
        unit: 'g',
        category: CATEGORIES.SPICES
      });
      break;

    case 'sabzi':
    default:
      ings.push({
        id: 'fresh_vegetables',
        name: `${name} (Fresh Vegetables)`,
        quantity: servingGrams || 120,
        unit: 'g',
        category: CATEGORIES.PRODUCE
      });
      ings.push({
        id: 'red_onion',
        name: 'Red Onion',
        quantity: 35,
        unit: 'g',
        category: CATEGORIES.PRODUCE
      });
      ings.push({
        id: 'fresh_tomato',
        name: 'Fresh Tomato',
        quantity: 35,
        unit: 'g',
        category: CATEGORIES.PRODUCE
      });
      ings.push({
        id: 'cooking_oil',
        name: 'Cooking Oil',
        quantity: 10,
        unit: 'ml',
        category: CATEGORIES.PANTRY
      });
      ings.push({
        id: 'basic_spices',
        name: 'Turmeric, Coriander Powder & Salt',
        quantity: 4,
        unit: 'g',
        category: CATEGORIES.SPICES
      });
      break;
  }

  return ings;
}

/**
 * Returns structured 1-serving ingredients and student-friendly preparation steps for a complete meal.
 * This is the SINGLE SOURCE OF TRUTH for both Recipe Page and Grocery List.
 */
export function getMealRecipeData(meal, dayName = 'Day', mealId = '') {
  if (!meal || !meal.items || !meal.items.length) {
    return {
      mealTitle: 'Balanced Meal',
      ingredients: [],
      steps: []
    };
  }

  const slotFormatted = (meal.slot || 'meal').charAt(0).toUpperCase() + (meal.slot || 'meal').slice(1);
  const sourceName = `${dayName} ${slotFormatted}`;

  // 1. Collect and deduplicate 1-serving ingredients across all dishes in this meal
  const ingMap = new Map();

  meal.items.forEach(dish => {
    const dishIngs = getDishIngredients(dish.name, dish.role, dish.servingGrams);
    dishIngs.forEach(ing => {
      const key = `${ing.name.toLowerCase().trim()}___${ing.unit.toLowerCase().trim()}`;
      if (ingMap.has(key)) {
        // Add quantity if item appears across multiple dishes within this meal
        const existing = ingMap.get(key);
        existing.quantity += ing.quantity;
      } else {
        ingMap.set(key, {
          id: ing.id,
          name: ing.name,
          quantity: ing.quantity,
          baseQty: ing.quantity, // groceryUtils backward compatibility
          unit: ing.unit,
          category: ing.category,
          sourceMealId: mealId,
          sourceMealName: sourceName
        });
      }
    });
  });

  const ingredients = Array.from(ingMap.values());

  // 2. Identify the primary roles in this meal for steps generation
  const mainDish = meal.items.find(x => x.role === 'main' || x.role === 'complete') || meal.items[0];
  const baseDish = meal.items.find(x => x.role === 'base');
  const sideDish = meal.items.find(x => x.role === 'side');

  const mainName = cleanDishName(mainDish?.name) || 'Main Dish';
  const baseName = baseDish ? cleanDishName(baseDish.name) : null;
  const sideName = sideDish ? cleanDishName(sideDish.name) : null;

  const mainCat = identifyDishCategory(mainName);

  // 3. Generate short, beginner-friendly, college/hostel student cooking steps
  let steps = [];

  if (mainCat === 'khichdi') {
    steps = [
      {
        step: 1,
        title: 'Prepare',
        time: '2 mins',
        desc: 'Wash the rice and dal together in a bowl until water runs clear, then drain the water.'
      },
      {
        step: 2,
        title: 'Sauté',
        time: '3 mins',
        desc: 'Heat 1 tsp oil in a pressure cooker or deep pan. Add cumin seeds and let them crackle. Add chopped onion and tomato and cook for 2 minutes.'
      },
      {
        step: 3,
        title: 'Cook',
        time: '8 mins',
        desc: 'Add the washed rice and dal, turmeric, salt, and 3 cups of water. Close lid and cook for 3 whistles (or simmer 12 minutes if in an open pot) until soft.'
      },
      {
        step: 4,
        title: 'Serve',
        time: '1 min',
        desc: `Mix well and serve hot with curd or a simple salad.`
      }
    ];
  } else if (mainCat === 'dal') {
    steps = [
      {
        step: 1,
        title: 'Prepare',
        time: '3 mins',
        desc: `Wash ${mainName.toLowerCase()} thoroughly 2–3 times. Finely chop onion, tomato, and green chillies.`
      },
      {
        step: 2,
        title: 'Boil',
        time: '10 mins',
        desc: 'Boil the dal with 2 cups water, a pinch of turmeric, and salt until completely soft and tender.'
      },
      {
        step: 3,
        title: 'Make Tadka',
        time: '3 mins',
        desc: 'Heat 1 tsp oil in a small pan. Add cumin seeds, chopped onion, and tomato. Cook for 2–3 minutes, then pour this tadka into the boiled dal.'
      },
      {
        step: 4,
        title: 'Serve',
        time: '2 mins',
        desc: `Stir well and serve hot${baseName ? ` alongside fresh ${baseName.toLowerCase()}` : ''}${sideName ? ` and ${sideName.toLowerCase()}` : ''}.`
      }
    ];
  } else if (mainCat === 'paneer' || mainCat === 'sabzi' || mainCat === 'legume' || mainCat === 'general_curry') {
    steps = [
      {
        step: 1,
        title: 'Prepare',
        time: '3 mins',
        desc: `Wash and chop the vegetables or paneer into small cubes. Chop onion and tomato.`
      },
      {
        step: 2,
        title: 'Sauté Base',
        time: '3 mins',
        desc: 'Heat 1 tsp oil in a pan. Add cumin seeds, chopped onion, and green chillies. Cook for 2 minutes until light brown.'
      },
      {
        step: 3,
        title: 'Cook',
        time: '6 mins',
        desc: `Add chopped tomato, turmeric, spices, and ${mainName.toLowerCase()}. Stir well, add 1/4 cup water, cover with a lid and cook on medium heat until tender.`
      },
      {
        step: 4,
        title: 'Serve',
        time: '1 min',
        desc: `Turn off the flame and serve hot${baseName ? ` with warm ${baseName.toLowerCase()}` : ''}${sideName ? ` and ${sideName.toLowerCase()}` : ''}.`
      }
    ];
  } else if (mainCat === 'poha' || mainCat === 'upma') {
    steps = [
      {
        step: 1,
        title: 'Prepare',
        time: '2 mins',
        desc: mainCat === 'poha'
          ? 'Rinse poha in a colander under running water for 30 seconds and drain completely.'
          : 'Dry roast the semolina (rava) in a pan on medium heat for 2–3 minutes until warm.'
      },
      {
        step: 2,
        title: 'Sauté',
        time: '3 mins',
        desc: 'Heat 1 tsp oil in a pan. Add mustard seeds, green chillies, and chopped onion. Cook for 2 minutes.'
      },
      {
        step: 3,
        title: 'Cook',
        time: '4 mins',
        desc: mainCat === 'poha'
          ? 'Add turmeric and salt. Gently fold in the drained poha. Cover and steam on low heat for 2 minutes.'
          : 'Add 1.5 cups water and salt. Bring to a boil, then slowly stir in roasted rava to prevent lumps. Cook for 2 minutes.'
      },
      {
        step: 4,
        title: 'Serve',
        time: '1 min',
        desc: 'Garnish with a squeeze of fresh lemon juice and fresh coriander. Serve hot.'
      }
    ];
  } else if (mainCat === 'egg') {
    steps = [
      {
        step: 1,
        title: 'Prepare',
        time: '2 mins',
        desc: 'Crack 2 eggs into a small bowl. Add a pinch of salt and black pepper, and whisk with a fork for 30 seconds.'
      },
      {
        step: 2,
        title: 'Sauté',
        time: '2 mins',
        desc: 'Heat 1 tsp oil in a pan. Add chopped onion and green chilli and cook for 1 minute.'
      },
      {
        step: 3,
        title: 'Cook',
        time: '3 mins',
        desc: 'Pour in the whisked eggs. Cook on medium heat, stirring gently if making bhurji (or flip once if making an omelet).'
      },
      {
        step: 4,
        title: 'Serve',
        time: '1 min',
        desc: `Serve hot${baseName ? ` with warm ${baseName.toLowerCase()}` : ''}.`
      }
    ];
  } else if (mainCat === 'sandwich') {
    steps = [
      {
        step: 1,
        title: 'Prepare',
        time: '2 mins',
        desc: 'Lay out the bread slices on a clean plate. Spread a thin layer of butter or chutney if desired.'
      },
      {
        step: 2,
        title: 'Assemble',
        time: '2 mins',
        desc: `Place the ${mainName.toLowerCase()} filling evenly between the bread slices and press gently.`
      },
      {
        step: 3,
        title: 'Toast',
        time: '3 mins',
        desc: 'Heat a pan or tawa with a drop of butter. Toast the sandwich on medium heat for 1–2 minutes per side until golden and crisp.'
      },
      {
        step: 4,
        title: 'Serve',
        time: '1 min',
        desc: 'Cut diagonally in half and serve warm.'
      }
    ];
  } else if (mainCat === 'oats' || mainCat === 'daliya') {
    steps = [
      {
        step: 1,
        title: 'Prepare',
        time: '1 min',
        desc: 'Measure out the oats/daliya and milk or water into a small cooking pot.'
      },
      {
        step: 2,
        title: 'Heat',
        time: '2 mins',
        desc: 'Place on medium heat and stir to combine well.'
      },
      {
        step: 3,
        title: 'Simmer',
        time: '4 mins',
        desc: 'Bring to a gentle boil, then reduce heat to low. Stir occasionally until thick and creamy.'
      },
      {
        step: 4,
        title: 'Serve',
        time: '1 min',
        desc: 'Pour into a bowl and serve warm.'
      }
    ];
  } else {
    // General Indian meal default
    steps = [
      {
        step: 1,
        title: 'Prepare',
        time: '3 mins',
        desc: `Wash ingredients and chop vegetables. Finely chop onion, green chillies, and tomato.`
      },
      {
        step: 2,
        title: 'Sauté',
        time: '3 mins',
        desc: 'Heat 1 tsp oil in a pan. Add cumin seeds and chopped onion, and cook for 2 minutes.'
      },
      {
        step: 3,
        title: 'Cook',
        time: '6 mins',
        desc: `Add tomato, turmeric, salt, and ${mainName.toLowerCase()}. Add a splash of water, cover, and cook on low heat until cooked through.`
      },
      {
        step: 4,
        title: 'Serve',
        time: '1 min',
        desc: `Serve hot${baseName ? ` with ${baseName.toLowerCase()}` : ''}${sideName ? ` and ${sideName.toLowerCase()}` : ''}.`
      }
    ];
  }

  // If there's a base dish like roti and it's not already in steps, ensure Step 3/4 mentions it
  if (baseName && mainCat !== 'khichdi' && mainCat !== 'poha' && mainCat !== 'upma' && mainCat !== 'sandwich') {
    // If roti/chapati, mention warming or rolling
    if (/roti|chapati|phulka|paratha/i.test(baseName) && steps[3]) {
      steps[3].desc = `Warm ${baseName.toLowerCase()} on a hot tawa for 1 minute. Plate together with ${mainName.toLowerCase()}${sideName ? ` and ${sideName.toLowerCase()}` : ''} and serve hot.`;
    }
  }

  return {
    mealTitle: `${mainName}${baseName ? ` with ${baseName}` : ''}`,
    ingredients,
    steps
  };
}
