/**
 * mealImageService.js
 * Client-side caching, batch resolution, and fallback handling for dynamic meal images.
 * Requests are proxied cleanly through the backend (/api/meal-image & /api/meal-images/batch)
 * so UNSPLASH_ACCESS_KEY stays strictly on the server.
 */

export const FALLBACK_MEAL_IMAGE = '/hero-food.png';
const STORAGE_CACHE_KEY = 'planmydiet_image_cache_v1';

const memoryCache = new Map();
const inFlightRequests = new Map();

// Hydrate memoryCache once from localStorage safely
try {
  const raw = localStorage.getItem(STORAGE_CACHE_KEY);
  if (raw) {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      Object.entries(parsed).forEach(([k, v]) => {
        if (v && v.imageUrl) memoryCache.set(k, v);
      });
    }
  }
} catch (e) {}

function persistCache() {
  try {
    const obj = {};
    // Keep up to 150 entries to stay well within localStorage limits
    const entries = Array.from(memoryCache.entries()).slice(-150);
    entries.forEach(([k, v]) => {
      obj[k] = v;
    });
    localStorage.setItem(STORAGE_CACHE_KEY, JSON.stringify(obj));
  } catch (e) {}
}

export function cleanDishTitle(name = '') {
  return String(name)
    .replace(/\([^)]*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractPrimaryDishName(rawName = '') {
  const cleaned = cleanDishTitle(rawName);
  if (!cleaned) return '';
  const primary = cleaned.split(/\s*(?:\+|&|\bwith\b|,)\s*/i)[0].trim();
  return primary || cleaned;
}

export function normalizeRecipeKey(name = '') {
  const primary = extractPrimaryDishName(name).toLowerCase();
  const slug = primary.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return slug || 'healthy-indian-meal';
}

/**
 * Extracts the primary searchable dish name from a PlanMyDiet meal object.
 */
export function getMealPrimaryDishName(meal, customTitle = '') {
  if (customTitle && customTitle.trim()) {
    return extractPrimaryDishName(customTitle);
  }
  if (!meal || !Array.isArray(meal.items) || meal.items.length === 0) {
    return cleanDishTitle(meal?.name || '');
  }
  const mainItem =
    meal.items.find(x => x.role === 'main' || x.role === 'complete') || meal.items[0];
  return extractPrimaryDishName(mainItem?.name || '');
}

/**
 * Synchronous cache check so MealDetailsPage and re-renders never trigger redundant API calls.
 */
export function getCachedMealImage(recipeName) {
  if (!recipeName) return null;
  const key = normalizeRecipeKey(recipeName);
  const cached = memoryCache.get(key);
  if (!cached || !cached.imageUrl) return null;

  // Allow periodic re-validation of fallback entries in case API key was added later
  if (cached.imageSource === 'fallback') {
    const ageMs = cached.cachedAt ? Date.now() - cached.cachedAt : Infinity;
    if (ageMs > 1000 * 60 * 5) {
      return null;
    }
  }
  return cached;
}

export function seedCachedMealImage(recipeName, entry) {
  if (!recipeName || !entry?.imageUrl) return;
  const key = normalizeRecipeKey(recipeName);
  memoryCache.set(key, {
    recipeKey: key,
    imageUrl: entry.imageUrl,
    imageSource: entry.imageSource || 'unsplash',
    altText: entry.altText || cleanDishTitle(recipeName),
    cachedAt: Date.now()
  });
  persistCache();
}

export function markMealImageInvalid(recipeName) {
  if (!recipeName) return;
  const key = normalizeRecipeKey(recipeName);
  memoryCache.delete(key);
  persistCache();
}

/**
 * Fetches or retrieves a cached meal image for a single recipe.
 * Never throws; returns fallback photo on failure.
 */
export async function fetchMealImage(recipeName, diet = 'veg', refresh = false) {
  const cleanName = extractPrimaryDishName(recipeName);
  if (!cleanName) {
    return {
      recipeKey: 'healthy-indian-meal',
      imageUrl: FALLBACK_MEAL_IMAGE,
      imageSource: 'fallback',
      altText: 'Indian vegetarian meal'
    };
  }

  const key = normalizeRecipeKey(cleanName);
  if (!refresh) {
    const hit = getCachedMealImage(cleanName);
    if (hit) return hit;
  }

  if (inFlightRequests.has(key) && !refresh) {
    return inFlightRequests.get(key);
  }

  const promise = (async () => {
    try {
      const params = new URLSearchParams({
        name: cleanName,
        diet: diet || 'veg'
      });
      if (refresh) params.set('refresh', '1');

      const res = await fetch(`/api/meal-image?${params.toString()}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();

      const entry = {
        recipeKey: data.recipeKey || key,
        imageUrl: data.imageUrl || FALLBACK_MEAL_IMAGE,
        imageSource: data.imageSource || 'fallback',
        altText: data.altText || cleanName,
        cachedAt: Date.now()
      };
      memoryCache.set(key, entry);
      persistCache();
      return entry;
    } catch (e) {
      return {
        recipeKey: key,
        imageUrl: FALLBACK_MEAL_IMAGE,
        imageSource: 'fallback',
        altText: cleanName
      };
    } finally {
      inFlightRequests.delete(key);
    }
  })();

  inFlightRequests.set(key, promise);
  return promise;
}

/**
 * Resolves images in a single batch call for multiple uncached meals (e.g. a day's 3 courses).
 */
export async function fetchBatchMealImages(recipeNames = [], diet = 'veg') {
  const resolved = {};
  const missing = [];

  for (const rawName of recipeNames) {
    const cleanName = extractPrimaryDishName(rawName);
    if (!cleanName) continue;
    const key = normalizeRecipeKey(cleanName);
    const cached = getCachedMealImage(cleanName);
    if (cached) {
      resolved[key] = cached;
    } else if (!missing.some(m => m.key === key)) {
      missing.push({ key, recipeName: cleanName, diet });
    }
  }

  if (missing.length === 0) {
    return resolved;
  }

  try {
    const res = await fetch('/api/meal-images/batch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        diet,
        meals: missing.map(m => ({ recipeName: m.recipeName, diet: m.diet }))
      })
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const returned = data?.images || {};

    missing.forEach(({ key, recipeName }) => {
      const img = returned[key] || {
        recipeKey: key,
        imageUrl: FALLBACK_MEAL_IMAGE,
        imageSource: 'fallback',
        altText: recipeName
      };
      const entry = { ...img, cachedAt: Date.now() };
      memoryCache.set(key, entry);
      resolved[key] = entry;
    });
    persistCache();
  } catch (e) {
    missing.forEach(({ key, recipeName }) => {
      resolved[key] = {
        recipeKey: key,
        imageUrl: FALLBACK_MEAL_IMAGE,
        imageSource: 'fallback',
        altText: recipeName
      };
    });
  }

  return resolved;
}
