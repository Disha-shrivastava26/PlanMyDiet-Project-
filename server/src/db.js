import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(__dirname, '../data');

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.resolve(dataDir, 'planmydiet.db');
export const db = new DatabaseSync(dbPath);

// Enable WAL mode for better concurrency and write performance
db.exec('PRAGMA journal_mode = WAL;');

// Initialize database schema tables
db.exec(`
  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    profile TEXT,
    questionnaire_state TEXT,
    active_route TEXT,
    created_at TEXT,
    updated_at TEXT
  );

  CREATE TABLE IF NOT EXISTS plans (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    week_number INTEGER DEFAULT 1,
    plan_json TEXT NOT NULL,
    is_active INTEGER DEFAULT 1,
    created_at TEXT,
    updated_at TEXT,
    FOREIGN KEY (session_id) REFERENCES sessions(id)
  );

  CREATE TABLE IF NOT EXISTS food_logs (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    day_idx INTEGER NOT NULL,
    slot TEXT NOT NULL,
    meal_title TEXT NOT NULL,
    is_custom INTEGER DEFAULT 0,
    servings REAL DEFAULT 1.0,
    items_json TEXT NOT NULL,
    kcal REAL NOT NULL,
    protein_g REAL NOT NULL,
    carbs_g REAL NOT NULL,
    fat_g REAL NOT NULL,
    fibre_g REAL DEFAULT 0,
    notes TEXT,
    logged_at TEXT NOT NULL,
    created_at TEXT,
    updated_at TEXT,
    FOREIGN KEY (session_id) REFERENCES sessions(id)
  );

  CREATE TABLE IF NOT EXISTS feedbacks (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    week_number INTEGER DEFAULT 1,
    feedback_json TEXT NOT NULL,
    created_at TEXT,
    FOREIGN KEY (session_id) REFERENCES sessions(id)
  );

  CREATE TABLE IF NOT EXISTS grocery_state (
    session_id TEXT PRIMARY KEY,
    meals_json TEXT,
    servings INTEGER DEFAULT 1,
    checked_json TEXT,
    updated_at TEXT,
    FOREIGN KEY (session_id) REFERENCES sessions(id)
  );

  CREATE TABLE IF NOT EXISTS image_cache (
    recipe_key TEXT PRIMARY KEY,
    recipe_name TEXT NOT NULL,
    image_url TEXT NOT NULL,
    image_source TEXT NOT NULL,
    query_used TEXT,
    alt_text TEXT,
    created_at TEXT
  );

  CREATE INDEX IF NOT EXISTS idx_plans_session ON plans(session_id, is_active);
  CREATE INDEX IF NOT EXISTS idx_food_logs_session ON food_logs(session_id, day_idx, slot);
  CREATE INDEX IF NOT EXISTS idx_food_logs_date ON food_logs(session_id, logged_at);
`);

// Safe additive schema migrations for plan versioning & scoped food logs
try {
  db.exec('ALTER TABLE plans ADD COLUMN profile_hash TEXT;');
} catch (e) {}
try {
  db.exec('ALTER TABLE food_logs ADD COLUMN plan_id TEXT;');
} catch (e) {}
db.exec('CREATE INDEX IF NOT EXISTS idx_food_logs_plan ON food_logs(session_id, plan_id, day_idx, slot);');

// --- Helper Functions ---

export function ensureSessionRow(sessionId) {
  if (!sessionId) return;
  const now = new Date().toISOString();
  db.prepare(`
    INSERT OR IGNORE INTO sessions (id, created_at, updated_at)
    VALUES (?, ?, ?)
  `).run(sessionId, now, now);
}

export function getSession(sessionId) {
  if (!sessionId) return null;
  const stmt = db.prepare('SELECT * FROM sessions WHERE id = ?');
  const row = stmt.get(sessionId);
  if (!row) return null;
  const routeVal = row.active_route ? JSON.parse(row.active_route) : null;
  return {
    id: row.id,
    profile: row.profile ? JSON.parse(row.profile) : null,
    questionnaireState: row.questionnaire_state ? JSON.parse(row.questionnaire_state) : null,
    activeRoute: routeVal,
    active_route: routeVal,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export function createOrUpdateSession(sessionId, data = {}) {
  const now = new Date().toISOString();
  const existing = getSession(sessionId);

  const profile = data.profile !== undefined ? data.profile : (existing?.profile || null);
  const qState = (data.questionnaireState !== undefined ? data.questionnaireState : data.questionnaire_state) ?? (existing?.questionnaireState || null);
  const route = (data.activeRoute !== undefined ? data.activeRoute : data.active_route) ?? (existing?.activeRoute || null);

  const profileStr = profile ? JSON.stringify(profile) : null;
  const qStateStr = qState ? JSON.stringify(qState) : null;
  const routeStr = route ? JSON.stringify(route) : null;

  if (!existing) {
    db.prepare(`
      INSERT INTO sessions (id, profile, questionnaire_state, active_route, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(sessionId, profileStr, qStateStr, routeStr, now, now);
  } else {
    db.prepare(`
      UPDATE sessions
      SET profile = ?, questionnaire_state = ?, active_route = ?, updated_at = ?
      WHERE id = ?
    `).run(profileStr, qStateStr, routeStr, now, sessionId);
  }

  return getSession(sessionId);
}

export function updateSessionRoute(sessionId, routeData) {
  const now = new Date().toISOString();
  const routeVal = typeof routeData === 'string' ? routeData : (routeData?.active_route || routeData?.activeRoute || routeData);
  const routeStr = routeVal ? JSON.stringify(routeVal) : null;
  db.prepare(`
    UPDATE sessions
    SET active_route = ?, updated_at = ?
    WHERE id = ?
  `).run(routeStr, now, sessionId);
  return getSession(sessionId);
}

export function getActivePlan(sessionId) {
  if (!sessionId) return null;
  const stmt = db.prepare('SELECT * FROM plans WHERE session_id = ? AND is_active = 1 ORDER BY created_at DESC LIMIT 1');
  const row = stmt.get(sessionId);
  if (!row) return null;
  const parsed = JSON.parse(row.plan_json);
  const profileHash = row.profile_hash || parsed.profileHash || null;
  return {
    id: row.id,
    weekNumber: row.week_number,
    profileHash,
    plan: {
      ...parsed,
      planId: row.id,
      weekNumber: row.week_number,
      profileHash
    },
    createdAt: row.created_at
  };
}

export function invalidateActivePlan(sessionId) {
  if (!sessionId) return false;
  const now = new Date().toISOString();
  const res = db.prepare('UPDATE plans SET is_active = 0, updated_at = ? WHERE session_id = ? AND is_active = 1').run(now, sessionId);
  return res.changes > 0;
}

export function saveActivePlan(sessionId, planData, weekNumber = 1, profileHash = null) {
  ensureSessionRow(sessionId);
  const now = new Date().toISOString();
  const planId = `plan_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

  const enrichedPlan = {
    ...planData,
    planId,
    weekNumber,
    profileHash
  };

  // Mark prior plans inactive for this session
  db.prepare('UPDATE plans SET is_active = 0, updated_at = ? WHERE session_id = ?').run(now, sessionId);

  // Insert active plan
  db.prepare(`
    INSERT INTO plans (id, session_id, week_number, plan_json, profile_hash, is_active, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, 1, ?, ?)
  `).run(planId, sessionId, weekNumber, JSON.stringify(enrichedPlan), profileHash, now, now);

  // Clear any old grocery state linked to previous plans
  saveGroceryState(sessionId, { meals: [], servings: 1, checked: {} });

  return {
    id: planId,
    weekNumber,
    profileHash,
    plan: enrichedPlan,
    createdAt: now
  };
}

// --- Food Logs ---

export function getFoodLogs(sessionId, dayIdx = null, planId = undefined) {
  if (!sessionId) return [];
  const effectivePlanId = planId !== undefined ? planId : (getActivePlan(sessionId)?.id || null);

  let stmt;
  let rows;
  if (effectivePlanId) {
    if (dayIdx !== null && dayIdx !== undefined) {
      stmt = db.prepare('SELECT * FROM food_logs WHERE session_id = ? AND plan_id = ? AND day_idx = ? ORDER BY logged_at ASC');
      rows = stmt.all(sessionId, effectivePlanId, Number(dayIdx));
    } else {
      stmt = db.prepare('SELECT * FROM food_logs WHERE session_id = ? AND plan_id = ? ORDER BY day_idx ASC, logged_at ASC');
      rows = stmt.all(sessionId, effectivePlanId);
    }
  } else {
    // Only return unscoped logs if no active plan exists (e.g., standalone log tests)
    if (dayIdx !== null && dayIdx !== undefined) {
      stmt = db.prepare("SELECT * FROM food_logs WHERE session_id = ? AND (plan_id IS NULL OR plan_id = '') AND day_idx = ? ORDER BY logged_at ASC");
      rows = stmt.all(sessionId, Number(dayIdx));
    } else {
      stmt = db.prepare("SELECT * FROM food_logs WHERE session_id = ? AND (plan_id IS NULL OR plan_id = '') ORDER BY day_idx ASC, logged_at ASC");
      rows = stmt.all(sessionId);
    }
  }

  return rows.map(r => ({
    id: r.id,
    sessionId: r.session_id,
    planId: r.plan_id || null,
    dayIdx: r.day_idx,
    slot: r.slot,
    mealTitle: r.meal_title,
    isCustom: Boolean(r.is_custom),
    servings: r.servings,
    items: JSON.parse(r.items_json || '[]'),
    totals: {
      kcal: r.kcal,
      proteinG: r.protein_g,
      carbsG: r.carbs_g,
      fatG: r.fat_g,
      fibreG: r.fibre_g
    },
    notes: r.notes || '',
    loggedAt: r.logged_at,
    createdAt: r.created_at,
    updatedAt: r.updated_at
  }));
}

export function addFoodLog(sessionId, logData) {
  ensureSessionRow(sessionId);
  const now = new Date().toISOString();
  const id = `log_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

  const activePlan = logData.planId ? { id: logData.planId } : getActivePlan(sessionId);
  const planId = activePlan?.id || null;
  const dayIdx = Number(logData.dayIdx ?? 0);
  const slot = String(logData.slot || 'lunch').toLowerCase();
  const mealTitle = String(logData.mealTitle || logData.mealName || 'Meal');
  const isCustom = logData.isCustom ? 1 : 0;
  const servings = Math.max(0.1, Number(logData.servings || 1));
  const items = Array.isArray(logData.items) ? logData.items : [];

  const rawKcal = logData.totals?.kcal ?? logData.calories ?? logData.kcal ?? 0;
  const rawProtein = logData.totals?.proteinG ?? logData.protein ?? logData.proteinG ?? 0;
  const rawCarbs = logData.totals?.carbsG ?? logData.carbs ?? logData.carbsG ?? 0;
  const rawFat = logData.totals?.fatG ?? logData.fat ?? logData.fatG ?? 0;
  const rawFibre = logData.totals?.fibreG ?? logData.fiber ?? logData.fibreG ?? 0;

  // Scale totals by servings if totals were calculated for 1 serving and passed directly
  const totals = {
    kcal: Math.round(Number(rawKcal) * (logData.totals ? 1 : servings) || 0),
    proteinG: Math.round(Number(rawProtein) * (logData.totals ? 1 : servings) || 0),
    carbsG: Math.round(Number(rawCarbs) * (logData.totals ? 1 : servings) || 0),
    fatG: Math.round(Number(rawFat) * (logData.totals ? 1 : servings) || 0),
    fibreG: Math.round(Number(rawFibre) * (logData.totals ? 1 : servings) || 0)
  };

  const notes = String(logData.notes || '');
  const loggedAt = logData.loggedAt || now;

  // Check if a log already exists for this exact plan version, day, and slot
  const existing = planId
    ? db.prepare('SELECT id FROM food_logs WHERE session_id = ? AND plan_id = ? AND day_idx = ? AND slot = ?').get(sessionId, planId, dayIdx, slot)
    : db.prepare("SELECT id FROM food_logs WHERE session_id = ? AND (plan_id IS NULL OR plan_id = '') AND day_idx = ? AND slot = ?").get(sessionId, dayIdx, slot);

  if (existing) {
    db.prepare(`
      UPDATE food_logs
      SET meal_title = ?, is_custom = ?, servings = ?, items_json = ?,
          kcal = ?, protein_g = ?, carbs_g = ?, fat_g = ?, fibre_g = ?,
          notes = ?, logged_at = ?, updated_at = ?
      WHERE id = ?
    `).run(
      mealTitle, isCustom, servings, JSON.stringify(items),
      totals.kcal, totals.proteinG, totals.carbsG, totals.fatG, totals.fibreG || 0,
      notes, loggedAt, now, existing.id
    );

    return {
      id: existing.id,
      sessionId,
      planId,
      dayIdx,
      slot,
      mealTitle,
      isCustom: Boolean(isCustom),
      servings,
      items,
      totals,
      notes,
      loggedAt,
      updatedAt: now
    };
  }

  db.prepare(`
    INSERT INTO food_logs (id, session_id, plan_id, day_idx, slot, meal_title, is_custom, servings, items_json, kcal, protein_g, carbs_g, fat_g, fibre_g, notes, logged_at, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id, sessionId, planId, dayIdx, slot, mealTitle, isCustom, servings, JSON.stringify(items),
    totals.kcal, totals.proteinG, totals.carbsG, totals.fatG, totals.fibreG || 0,
    notes, loggedAt, now, now
  );

  return {
    id,
    sessionId,
    planId,
    dayIdx,
    slot,
    mealTitle,
    isCustom: Boolean(isCustom),
    servings,
    items,
    totals,
    notes,
    loggedAt,
    createdAt: now,
    updatedAt: now
  };
}

export function updateFoodLog(logId, sessionId, logData) {
  const now = new Date().toISOString();
  const existing = db.prepare('SELECT * FROM food_logs WHERE id = ? AND session_id = ?').get(logId, sessionId);
  if (!existing) return null;

  const mealTitle = logData.mealTitle !== undefined ? String(logData.mealTitle) : (logData.mealName !== undefined ? String(logData.mealName) : existing.meal_title);
  const isCustom = logData.isCustom !== undefined ? (logData.isCustom ? 1 : 0) : existing.is_custom;
  const servings = logData.servings !== undefined ? Math.max(0.1, Number(logData.servings)) : existing.servings;
  const items = logData.items !== undefined ? logData.items : JSON.parse(existing.items_json);

  const ratio = existing.servings > 0 ? servings / existing.servings : 1;
  const totals = logData.totals !== undefined ? {
    kcal: Math.round(Number(logData.totals.kcal || 0)),
    proteinG: Math.round(Number(logData.totals.proteinG || 0)),
    carbsG: Math.round(Number(logData.totals.carbsG || 0)),
    fatG: Math.round(Number(logData.totals.fatG || 0)),
    fibreG: Math.round(Number(logData.totals.fibreG || 0))
  } : {
    kcal: Math.round(existing.kcal * ratio),
    proteinG: Math.round(existing.protein_g * ratio),
    carbsG: Math.round(existing.carbs_g * ratio),
    fatG: Math.round(existing.fat_g * ratio),
    fibreG: Math.round(existing.fibre_g * ratio)
  };
  const notes = logData.notes !== undefined ? String(logData.notes) : (existing.notes || '');

  db.prepare(`
    UPDATE food_logs
    SET meal_title = ?, is_custom = ?, servings = ?, items_json = ?,
        kcal = ?, protein_g = ?, carbs_g = ?, fat_g = ?, fibre_g = ?,
        notes = ?, updated_at = ?
    WHERE id = ? AND session_id = ?
  `).run(
    mealTitle, isCustom, servings, JSON.stringify(items),
    totals.kcal, totals.proteinG, totals.carbsG, totals.fatG, totals.fibreG || 0,
    notes, now, logId, sessionId
  );

  return {
    id: logId,
    sessionId,
    dayIdx: existing.day_idx,
    slot: existing.slot,
    mealTitle,
    isCustom: Boolean(isCustom),
    servings,
    items,
    totals,
    notes,
    loggedAt: existing.logged_at,
    updatedAt: now
  };
}

export function deleteFoodLog(logId, sessionId) {
  const res = db.prepare('DELETE FROM food_logs WHERE id = ? AND session_id = ?').run(logId, sessionId);
  return res.changes > 0;
}

// --- Grocery State ---

export function getGroceryState(sessionId) {
  if (!sessionId) return null;
  const row = db.prepare('SELECT * FROM grocery_state WHERE session_id = ?').get(sessionId);
  if (!row) return null;
  return {
    meals: row.meals_json ? JSON.parse(row.meals_json) : [],
    servings: row.servings || 1,
    checked: row.checked_json ? JSON.parse(row.checked_json) : {},
    updatedAt: row.updated_at
  };
}

export function saveGroceryState(sessionId, data) {
  ensureSessionRow(sessionId);
  const now = new Date().toISOString();
  const mealsStr = JSON.stringify(data.meals || []);
  const servings = Math.max(1, Number(data.servings || 1));
  const checkedStr = JSON.stringify(data.checked || {});

  db.prepare(`
    INSERT INTO grocery_state (session_id, meals_json, servings, checked_json, updated_at)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(session_id) DO UPDATE SET
      meals_json = excluded.meals_json,
      servings = excluded.servings,
      checked_json = excluded.checked_json,
      updated_at = excluded.updated_at
  `).run(sessionId, mealsStr, servings, checkedStr, now);

  return { ok: true, meals: data.meals || [], servings, checked: data.checked || {}, updatedAt: now };
}

// --- Feedbacks ---

export function saveFeedback(sessionId, feedbackData) {
  ensureSessionRow(sessionId);
  const now = new Date().toISOString();
  const id = `fb_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const weekNumber = Number(feedbackData.weekNumber || 1);

  db.prepare(`
    INSERT INTO feedbacks (id, session_id, week_number, feedback_json, created_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(id, sessionId, weekNumber, JSON.stringify(feedbackData), now);

  return { id, sessionId, weekNumber, feedback: feedbackData, createdAt: now };
}

export function getFeedbacks(sessionId) {
  if (!sessionId) return [];
  const rows = db.prepare('SELECT * FROM feedbacks WHERE session_id = ? ORDER BY created_at DESC').all(sessionId);
  return rows.map(r => ({
    id: r.id,
    weekNumber: r.week_number,
    feedback: JSON.parse(r.feedback_json),
    createdAt: r.created_at
  }));
}

// --- Recipe Image Cache ---

export function getCachedRecipeImage(recipeKey) {
  if (!recipeKey) return null;
  const row = db.prepare('SELECT * FROM image_cache WHERE recipe_key = ?').get(recipeKey);
  if (!row) return null;
  return {
    recipeKey: row.recipe_key,
    recipeName: row.recipe_name,
    imageUrl: row.image_url,
    imageSource: row.image_source,
    queryUsed: row.query_used,
    altText: row.alt_text,
    createdAt: row.created_at
  };
}

export function saveCachedRecipeImage(entry) {
  if (!entry?.recipeKey || !entry?.imageUrl) return null;
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO image_cache (recipe_key, recipe_name, image_url, image_source, query_used, alt_text, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(recipe_key) DO UPDATE SET
      recipe_name = excluded.recipe_name,
      image_url = excluded.image_url,
      image_source = excluded.image_source,
      query_used = excluded.query_used,
      alt_text = excluded.alt_text,
      created_at = excluded.created_at
  `).run(
    entry.recipeKey,
    entry.recipeName || '',
    entry.imageUrl,
    entry.imageSource || 'unsplash',
    entry.queryUsed || '',
    entry.altText || '',
    now
  );
  return getCachedRecipeImage(entry.recipeKey);
}

export function deleteCachedRecipeImage(recipeKey) {
  if (!recipeKey) return false;
  const res = db.prepare('DELETE FROM image_cache WHERE recipe_key = ?').run(recipeKey);
  return res.changes > 0;
}
