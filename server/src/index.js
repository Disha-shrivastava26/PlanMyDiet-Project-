import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { USABLE, stats } from './dishes.js';
import { targets, valid, combosFor, arrange, assemble, grocery, SLOTS } from './lib.js';
import {
  getSession,
  createOrUpdateSession,
  updateSessionRoute,
  getActivePlan,
  invalidateActivePlan,
  saveActivePlan,
  getFoodLogs,
  addFoodLog,
  updateFoodLog,
  deleteFoodLog,
  getGroceryState,
  saveGroceryState,
  saveFeedback,
  getFeedbacks,
  getCachedRecipeImage
} from './db.js';
import {
  resolveMealImage,
  extractPrimaryDishName,
  normalizeRecipeKey
} from './imageService.js';

function computeProfileHash(profile = {}) {
  const normalized = {
    ageBracket: String(profile.ageBracket || '25-34'),
    sex: String(profile.sex || 'female'),
    heightCm: Number(profile.heightCm || 175),
    weightKg: Number(profile.weightKg || 68),
    goal: String(profile.goal || 'lose'),
    sleep: String(profile.sleep || '7-8'),
    water: String(profile.water || '2.0-3.0'),
    activity: String(profile.activity || 'moderate'),
    diet: String(profile.diet || 'veg'),
    exclusions: [...(Array.isArray(profile.exclusions) ? profile.exclusions : [])]
      .map(x => String(x).toLowerCase().trim())
      .filter(Boolean)
      .sort()
  };
  return JSON.stringify(normalized);
}

function attachCachedMealImages(plan) {
  if (!plan?.days) return plan;
  return {
    ...plan,
    days: plan.days.map(day => ({
      ...day,
      meals: (day.meals || []).map(meal => {
        if (meal.imageUrl) return meal;
        const mainItem = meal.items?.find(x => x.role === 'main' || x.role === 'complete') || meal.items?.[0];
        const key = normalizeRecipeKey(mainItem?.name || '');
        const cached = getCachedRecipeImage(key);
        if (cached && cached.imageSource === 'unsplash') {
          return {
            ...meal,
            imageUrl: cached.imageUrl,
            imageSource: cached.imageSource
          };
        }
        return meal;
      })
    }))
  };
}

const app = express();
app.use(cors(), express.json({ limit: '1mb' }));

const OK = {
  veg: ['vegan', 'vegetarian', 'eggetarian'],
  vegan: ['vegan'],
  nonveg: ['vegan', 'vegetarian', 'eggetarian', 'non_vegetarian']
};

// Middleware: Session identification
app.use((req, res, next) => {
  let sessionId = req.headers['x-session-id'] || req.query.sessionId || req.body?.sessionId;
  if (!sessionId || typeof sessionId !== 'string' || !sessionId.trim()) {
    sessionId = `pmd_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }
  req.sessionId = String(sessionId).trim();
  res.setHeader('X-Session-Id', req.sessionId);
  next();
});

// 1. Health & Statistics
app.get('/api/health', (_, r) => r.json({ ok: true, ...stats() }));

// 2. Session Management
app.get('/api/session', (req, res) => {
  try {
    let session = getSession(req.sessionId);
    if (!session) {
      session = createOrUpdateSession(req.sessionId, {});
    }

    const activePlanObj = getActivePlan(req.sessionId);
    const activePlanId = activePlanObj?.id || null;
    const foodLogs = getFoodLogs(req.sessionId, null, activePlanId);
    const groceryState = getGroceryState(req.sessionId);
    const feedbacks = getFeedbacks(req.sessionId);

    const sessionHash = session?.profile ? computeProfileHash(session.profile) : null;
    const planHash = activePlanObj?.profileHash || (activePlanObj?.plan?.profile ? computeProfileHash(activePlanObj.plan.profile) : null);
    const isPlanStale = Boolean(activePlanObj && sessionHash && planHash && sessionHash !== planHash);

    res.json({
      session,
      plan: activePlanObj?.plan ? attachCachedMealImages(activePlanObj.plan) : null,
      planId: activePlanId,
      profileHash: planHash,
      isPlanStale,
      weekNumber: activePlanObj?.weekNumber || 1,
      foodLogs,
      groceryState,
      feedbacks
    });
  } catch (e) {
    console.error('Session retrieval failed:', e);
    res.status(500).json({ error: 'Failed to retrieve session' });
  }
});

app.post('/api/session', (req, res) => {
  try {
    const session = createOrUpdateSession(req.sessionId, req.body || {});
    res.json({ session });
  } catch (e) {
    console.error('Session update failed:', e);
    res.status(500).json({ error: 'Failed to update session' });
  }
});

app.patch('/api/session/route', (req, res) => {
  try {
    const activeRoute = req.body?.activeRoute || req.body?.active_route;
    updateSessionRoute(req.sessionId, activeRoute);
    res.json({ ok: true, activeRoute });
  } catch (e) {
    console.error('Route update failed:', e);
    res.status(500).json({ error: 'Failed to update route' });
  }
});

// 3. 7-Day Plan Generation & Retrieval (Persistent)
app.get('/api/plan', (req, res) => {
  try {
    const active = getActivePlan(req.sessionId);
    if (!active) {
      return res.status(404).json({ error: 'No active plan found' });
    }
    res.json(attachCachedMealImages(active.plan));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Could not fetch plan' });
  }
});

app.post('/api/plan/invalidate', (req, res) => {
  try {
    const invalidated = invalidateActivePlan(req.sessionId);
    saveGroceryState(req.sessionId, { meals: [], servings: 1, checked: {} });
    res.json({ ok: true, invalidated });
  } catch (e) {
    console.error('Failed to invalidate plan:', e);
    res.status(500).json({ error: 'Could not invalidate active plan' });
  }
});

app.post('/api/plan', async (req, res) => {
  try {
    const rawBody = req.body || {};
    const { isNextWeek, ...p } = rawBody;
    if (!valid(p)) return res.status(400).json({ error: 'Invalid profile' });

    const profileHash = computeProfileHash(p);
    const t = targets(p);
    const ex = (p.exclusions || []).map(x => String(x).toLowerCase());
    const dishes = USABLE.filter(
      d =>
        (OK[p.diet] || OK.nonveg).includes(d.diet) &&
        !d.allergens.some(a => ex.includes(a)) &&
        !ex.some(e => d.name.toLowerCase().includes(e))
    );

    const C = {};
    for (const s of SLOTS) {
      C[s] = combosFor(dishes, s, t);
      if (C[s].length < 7) {
        return res.status(422).json({ error: `Not enough ${s} meals for these filters` });
      }
    }

    const sel = await arrange(C, t);
    const fullPlan = {
      profile: p,
      targets: t,
      days: assemble(C, sel),
      usedFallback: sel.usedFallback
    };

    // Determine weekNumber (e.g. from existing active plan + 1 if generating next week)
    const existing = getActivePlan(req.sessionId);
    const weekNumber = isNextWeek && existing ? existing.weekNumber + 1 : 1;

    // Persist new versioned plan in DB (deactivates prior plans & resets grocery state)
    const saved = saveActivePlan(req.sessionId, fullPlan, weekNumber, profileHash);

    // Save profile and route to session
    createOrUpdateSession(req.sessionId, {
      profile: p,
      activeRoute: { name: 'dashboard', dayIdx: 0 }
    });

    res.json(attachCachedMealImages(saved.plan));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Could not generate plan' });
  }
});

// 4. Food Logs (Tracking actual food intake & partial servings)
app.get('/api/logs', (req, res) => {
  try {
    const dayIdx = req.query.dayIdx !== undefined ? Number(req.query.dayIdx) : null;
    const logs = getFoodLogs(req.sessionId, dayIdx);
    res.json(logs);
  } catch (e) {
    console.error('Failed to get food logs:', e);
    res.status(500).json({ error: 'Could not fetch food logs' });
  }
});

app.post('/api/logs', (req, res) => {
  try {
    const body = req.body || {};
    const mealTitle = body.mealTitle || body.mealName;
    if (body.dayIdx === undefined || !body.slot || !mealTitle) {
      return res.status(400).json({ error: 'Missing required fields: dayIdx, slot, mealTitle' });
    }

    const log = addFoodLog(req.sessionId, { ...body, mealTitle });
    res.status(201).json(log);
  } catch (e) {
    console.error('Failed to add food log:', e);
    res.status(500).json({ error: 'Could not save food log' });
  }
});

app.put('/api/logs/:logId', (req, res) => {
  try {
    const { logId } = req.params;
    const updated = updateFoodLog(logId, req.sessionId, req.body || {});
    if (!updated) {
      return res.status(404).json({ error: 'Food log not found' });
    }
    res.json(updated);
  } catch (e) {
    console.error('Failed to update food log:', e);
    res.status(500).json({ error: 'Could not update food log' });
  }
});

app.delete('/api/logs/:logId', (req, res) => {
  try {
    const { logId } = req.params;
    const success = deleteFoodLog(logId, req.sessionId);
    if (!success) {
      return res.status(404).json({ error: 'Food log not found' });
    }
    res.json({ ok: true, deletedId: logId });
  } catch (e) {
    console.error('Failed to delete food log:', e);
    res.status(500).json({ error: 'Could not delete food log' });
  }
});

// 5. Dish Search for "Log a Different Meal"
app.get('/api/dishes/search', (req, res) => {
  try {
    const q = String(req.query.q || '').trim().toLowerCase();
    const diet = req.query.diet;

    let filtered = USABLE;
    if (diet && OK[diet]) {
      filtered = filtered.filter(d => OK[diet].includes(d.diet));
    }

    if (q) {
      filtered = filtered.filter(d => d.name.toLowerCase().includes(q));
    }

    // Limit to 25 items for snappy autocomplete
    const results = filtered.slice(0, 25).map(d => ({
      id: d.id,
      name: d.name,
      role: d.role,
      diet: d.diet,
      servingGrams: d.servingGrams,
      per100g: d.per100g
    }));

    res.json(results);
  } catch (e) {
    console.error('Dish search failed:', e);
    res.status(500).json({ error: 'Search failed' });
  }
});

// 6. Feedbacks
app.post('/api/feedback', (req, res) => {
  try {
    const fb = req.body || {};
    const saved = saveFeedback(req.sessionId, fb);
    res.status(201).json(saved);
  } catch (e) {
    console.error('Feedback save failed:', e);
    res.status(500).json({ error: 'Could not save feedback' });
  }
});

app.get('/api/feedback', (req, res) => {
  try {
    const feedbacks = getFeedbacks(req.sessionId);
    res.json(feedbacks);
  } catch (e) {
    console.error('Feedback fetch failed:', e);
    res.status(500).json({ error: 'Could not fetch feedbacks' });
  }
});

// 7. Grocery State & Consolidation
app.post('/api/grocery/sync', (req, res) => {
  try {
    const saved = saveGroceryState(req.sessionId, req.body || {});
    res.json(saved);
  } catch (e) {
    console.error('Grocery sync failed:', e);
    res.status(500).json({ error: 'Could not sync grocery state' });
  }
});

app.post('/api/grocery', async (req, res) => {
  try {
    const plan = req.body;
    if (!Array.isArray(plan?.days) || !plan.days.length) {
      return res.status(400).json({ error: 'Invalid plan' });
    }
    res.json(await grocery(plan));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Grocery failed' });
  }
});

// 8. Dynamic Meal Image Lookup (Unsplash API proxy + SQLite Cache)
app.get('/api/meal-image', async (req, res) => {
  try {
    const recipeName = String(req.query.name || req.query.query || '').trim();
    const diet = String(req.query.diet || 'veg').trim();
    const refresh = req.query.refresh === '1' || req.query.refresh === 'true';

    if (!recipeName) {
      return res.json({
        recipeKey: 'healthy-indian-meal',
        recipeName: 'Indian Vegetarian Meal',
        imageUrl: '/hero-food.png',
        imageSource: 'fallback',
        altText: 'Balanced Indian meal'
      });
    }

    const result = await resolveMealImage({ recipeName, diet, refresh });
    res.json(result);
  } catch (e) {
    console.error('Meal image lookup error:', e);
    // Graceful fallback — never break dashboard or detail view
    res.json({
      recipeKey: 'healthy-indian-meal',
      recipeName: String(req.query.name || 'Indian Meal'),
      imageUrl: '/hero-food.png',
      imageSource: 'fallback',
      altText: 'Balanced Indian meal'
    });
  }
});

app.post('/api/meal-images/batch', async (req, res) => {
  try {
    const meals = Array.isArray(req.body?.meals) ? req.body.meals.slice(0, 25) : [];
    const defaultDiet = String(req.body?.diet || 'veg');
    const images = {};

    const uniqueEntries = new Map();
    for (const m of meals) {
      const name = String(m?.recipeName || m?.name || '').trim();
      if (!name) continue;
      const key = normalizeRecipeKey(name);
      if (!uniqueEntries.has(key)) {
        uniqueEntries.set(key, { recipeName: name, diet: m?.diet || defaultDiet });
      }
    }

    const entries = Array.from(uniqueEntries.entries());
    // Resolve cleanly in small batches of 3 to stay friendly with Unsplash API concurrency limits
    for (let idx = 0; idx < entries.length; idx += 3) {
      const chunk = entries.slice(idx, idx + 3);
      const settled = await Promise.all(
        chunk.map(([, payload]) => resolveMealImage(payload))
      );
      chunk.forEach(([key], j) => {
        images[key] = settled[j];
      });
    }

    res.json({ images });
  } catch (e) {
    console.error('Batch meal images failed:', e);
    res.json({ images: {} });
  }
});

app.listen(process.env.PORT || 5000, () => {
  console.log('API ready with SQLite database persistence', stats());
});
