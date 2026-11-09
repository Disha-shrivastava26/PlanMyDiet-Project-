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
  saveActivePlan,
  getFoodLogs,
  addFoodLog,
  updateFoodLog,
  deleteFoodLog,
  getGroceryState,
  saveGroceryState,
  saveFeedback,
  getFeedbacks
} from './db.js';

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
    const foodLogs = getFoodLogs(req.sessionId);
    const groceryState = getGroceryState(req.sessionId);
    const feedbacks = getFeedbacks(req.sessionId);

    res.json({
      session,
      plan: activePlanObj?.plan || null,
      planId: activePlanObj?.id || null,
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
    res.json(active.plan);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Could not fetch plan' });
  }
});

app.post('/api/plan', async (req, res) => {
  try {
    const p = req.body || {};
    if (!valid(p)) return res.status(400).json({ error: 'Invalid profile' });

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
    const weekNumber = req.body?.isNextWeek && existing ? existing.weekNumber + 1 : 1;

    // Persist plan in DB
    const saved = saveActivePlan(req.sessionId, fullPlan, weekNumber);

    // Save profile and route to session
    createOrUpdateSession(req.sessionId, {
      profile: p,
      activeRoute: { name: 'dashboard', dayIdx: 0 }
    });

    res.json({
      ...fullPlan,
      planId: saved.id,
      weekNumber: saved.weekNumber
    });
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

app.listen(process.env.PORT || 5000, () => {
  console.log('API ready with SQLite database persistence', stats());
});
