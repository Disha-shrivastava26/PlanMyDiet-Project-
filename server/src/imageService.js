import {
  getCachedRecipeImage,
  saveCachedRecipeImage,
  deleteCachedRecipeImage
} from './db.js';

const FALLBACK_IMAGE_URL = '/hero-food.png';
const UNSPLASH_API_BASE = 'https://api.unsplash.com/search/photos';

// Deduplicate concurrent identical lookups across components/tabs
const inFlightRequests = new Map();

const EXCLUDED_KEYWORDS = [
  'portrait',
  'selfie',
  'person standing',
  'man eating',
  'woman eating',
  'crowd',
  'waiter',
  'chef portrait',
  'group of people',
  'packaging',
  'supermarket',
  'grocery shelf',
  'billboard',
  'poster',
  'advertisement',
  'neon sign',
  'signboard',
  'receipt',
  'barcode',
  'logo',
  'flyer'
];

const NON_VEG_KEYWORDS = [
  'chicken',
  'mutton',
  'beef',
  'pork',
  'fish',
  'shrimp',
  'prawn',
  'seafood',
  'steak',
  'bacon',
  'salmon',
  'crab',
  'turkey',
  'lamb',
  'meat'
];

const NON_VEGAN_KEYWORDS = [
  ...NON_VEG_KEYWORDS,
  'egg',
  'paneer',
  'cheese',
  'butter',
  'ghee',
  'milk',
  'yogurt',
  'curd',
  'cream'
];

const FOOD_HINTS = [
  'food',
  'dish',
  'meal',
  'curry',
  'bowl',
  'plate',
  'indian',
  'masala',
  'breakfast',
  'lunch',
  'dinner',
  'lentil',
  'dal',
  'rice',
  'roti',
  'naan',
  'bread',
  'salad',
  'soup',
  'vegetable',
  'paneer',
  'khichdi',
  'pulao',
  'biryani',
  'dosa',
  'idli',
  'poha',
  'upma',
  'chilla',
  'chutney',
  'thali',
  'cuisine',
  'spices',
  'recipe',
  'cooked',
  'vegetarian',
  'healthy food'
];

export function cleanRecipeName(rawName = '') {
  return String(rawName)
    .replace(/\([^)]*\)/g, '') // Strip Hindi/parenthetical qualifiers e.g. "(Kanda Poha)"
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractPrimaryDishName(rawName = '') {
  const cleaned = cleanRecipeName(rawName);
  if (!cleaned) return '';
  // For combined meals like "Palak Paneer + Roti" or "Rajma with Chawal", query the primary dish
  const primary = cleaned.split(/\s*(?:\+|&|\bwith\b|,)\s*/i)[0].trim();
  return primary || cleaned;
}

export function normalizeRecipeKey(name = '') {
  const primary = extractPrimaryDishName(name).toLowerCase();
  const slug = primary.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return slug || 'healthy-indian-meal';
}

export function buildSearchQueries(recipeName, diet = 'veg') {
  const primary = extractPrimaryDishName(recipeName);
  const fullClean = cleanRecipeName(recipeName);
  const queries = [];

  if (primary) {
    // 1. Exact recipe name
    queries.push({ query: primary, requireFoodHint: true });

    // 2. Exact recipe name + Indian food context
    if (!/\bindian\b/i.test(primary) && !/\bfood\b/i.test(primary)) {
      queries.push({ query: `${primary} Indian food`, requireFoodHint: false });
    }
  }

  // If full recipe name differs meaningfully from primary (e.g. includes side/grain), try space-joined form
  const cleanJoined = fullClean.replace(/\s*[+&]\s*/g, ' ').replace(/\s+/g, ' ').trim();
  if (cleanJoined && cleanJoined.toLowerCase() !== primary.toLowerCase()) {
    queries.push({ query: `${cleanJoined} Indian food`, requireFoodHint: false });
  }

  // Simplified two-word dish query when exact dish name is long
  const words = primary.split(/\s+/).filter(w => w.length > 2);
  if (words.length >= 3) {
    queries.push({ query: `${words.slice(0, 2).join(' ')} Indian food`, requireFoodHint: false });
  }

  // 3. Broad dietary fallback query
  const broadQuery =
    diet === 'vegan'
      ? 'Indian vegan food'
      : diet === 'nonveg'
      ? 'Indian home cooked food'
      : 'Indian vegetarian food';
  queries.push({ query: broadQuery, requireFoodHint: false });

  // Deduplicate keeping order
  const seen = new Set();
  return queries.filter(item => {
    const key = item.query.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function getMetadataText(photo) {
  const parts = [
    photo.alt_description || '',
    photo.description || '',
    Array.isArray(photo.tags) ? photo.tags.map(t => t.title || '').join(' ') : ''
  ];
  return parts.join(' ').toLowerCase();
}

export function selectBestFoodPhoto(results, recipeName, diet = 'veg', requireFoodHint = false) {
  if (!Array.isArray(results) || results.length === 0) return null;

  const primaryTokens = extractPrimaryDishName(recipeName)
    .toLowerCase()
    .split(/\s+/)
    .filter(w => w.length > 2);

  const dietBlocked =
    diet === 'vegan'
      ? NON_VEGAN_KEYWORDS
      : diet === 'veg'
      ? NON_VEG_KEYWORDS
      : [];

  let best = null;
  let bestScore = -Infinity;

  for (const photo of results) {
    if (!photo?.urls?.regular) continue;
    if ((photo.width || 0) < 400) continue;

    const meta = getMetadataText(photo);

    // Reject people portraits, text/ads, and packaging
    if (EXCLUDED_KEYWORDS.some(word => meta.includes(word))) {
      continue;
    }

    // Enforce diet rules
    if (dietBlocked.length > 0 && dietBlocked.some(word => new RegExp(`\\b${word}\\b`, 'i').test(meta))) {
      continue;
    }

    const hasFoodHint = FOOD_HINTS.some(hint => meta.includes(hint));
    if (requireFoodHint && !hasFoodHint) {
      continue;
    }

    let score = 0;

    // Keyword relevance with recipe tokens
    for (const token of primaryTokens) {
      if (meta.includes(token)) score += 4;
    }

    if (hasFoodHint) score += 2;
    if (meta.includes('indian')) score += 2;

    // Prefer horizontal/square culinary framing without awkward narrow vertical crops
    if (photo.width && photo.height) {
      const ratio = photo.width / photo.height;
      if (ratio >= 0.85 && ratio <= 1.8) score += 2;
    }

    // Subtle popularity signal
    score += Math.min(2, (photo.likes || 0) / 100);

    if (score > bestScore) {
      bestScore = score;
      best = photo;
    }
  }

  return best;
}

async function searchUnsplashPhotos(query, accessKey) {
  const url = new URL(UNSPLASH_API_BASE);
  url.searchParams.set('query', query);
  url.searchParams.set('per_page', '10');
  url.searchParams.set('content_filter', 'high');

  const response = await fetch(url.toString(), {
    method: 'GET',
    headers: {
      Authorization: `Client-ID ${accessKey}`,
      'Accept-Version': 'v1'
    },
    signal: AbortSignal.timeout(6000)
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Unsplash HTTP ${response.status}: ${errText.slice(0, 120)}`);
  }

  const data = await response.json();
  return Array.isArray(data?.results) ? data.results : [];
}

/**
 * Resolves a relevant food image URL for a given recipe/meal name.
 * Uses SQLite cache first, then falls back cleanly through Unsplash query tiers,
 * and guarantees a clean default vegetarian meal image if Unsplash is unavailable.
 */
export async function resolveMealImage({ recipeName, diet = 'veg', refresh = false } = {}) {
  const cleanName = extractPrimaryDishName(recipeName) || 'Indian Vegetarian Meal';
  const recipeKey = normalizeRecipeKey(cleanName);
  const accessKey = (process.env.UNSPLASH_ACCESS_KEY || '').trim();

  if (refresh) {
    deleteCachedRecipeImage(recipeKey);
  } else {
    const cached = getCachedRecipeImage(recipeKey);
    if (cached) {
      // Return Unsplash cache hits immediately
      if (cached.imageSource === 'unsplash') {
        return cached;
      }
      // If previously cached when no Unsplash API key was configured, upgrade immediately once a key exists
      const canUpgradeFallback = Boolean(accessKey && cached.queryUsed === 'no-api-key');
      const cachedRecently =
        cached.createdAt && Date.now() - Date.parse(cached.createdAt) < 1000 * 60 * 10;
      if (!accessKey || (!canUpgradeFallback && cachedRecently)) {
        return cached;
      }
    }
  }

  // If another request for this exact recipe key is already in flight, share it
  if (inFlightRequests.has(recipeKey)) {
    return inFlightRequests.get(recipeKey);
  }

  const promise = (async () => {
    try {
      if (accessKey) {
        const queryTiers = buildSearchQueries(cleanName, diet);

        for (const tier of queryTiers) {
          try {
            const results = await searchUnsplashPhotos(tier.query, accessKey);
            const selected = selectBestFoodPhoto(results, cleanName, diet, tier.requireFoodHint);

            if (selected && selected.urls?.regular) {
              // Request an optimized width while preserving high quality for detail hero view
              const baseUrl = selected.urls.regular;
              const entry = {
                recipeKey,
                recipeName: cleanName,
                imageUrl: baseUrl,
                imageSource: 'unsplash',
                queryUsed: tier.query,
                altText: selected.alt_description || cleanName
              };
              return saveCachedRecipeImage(entry) || entry;
            }
          } catch (tierErr) {
            // If Unsplash rate limit or auth error occurs, stop querying immediately and fall back cleanly
            console.warn(`Unsplash query "${tier.query}" fallback triggered:`, tierErr.message);
            if (tierErr.message.includes('401') || tierErr.message.includes('403') || tierErr.message.includes('429')) {
              break;
            }
          }
        }
      }

      // Guaranteed visual fallback
      const fallbackEntry = {
        recipeKey,
        recipeName: cleanName,
        imageUrl: FALLBACK_IMAGE_URL,
        imageSource: 'fallback',
        queryUsed: accessKey ? 'default-fallback' : 'no-api-key',
        altText: `${cleanName} meal`
      };
      return saveCachedRecipeImage(fallbackEntry) || fallbackEntry;
    } finally {
      inFlightRequests.delete(recipeKey);
    }
  })();

  inFlightRequests.set(recipeKey, promise);
  return promise;
}
