# PlanMyDiet: MVP Build Prompt

> Paste this whole file into your AI coding tool (Claude Code, Cursor, etc.) together with the 14 design PNGs.
> Build in the phases listed in Section 17. Stop after each phase and show me what works before continuing.

---

## 1. Role and goal

You are a senior full-stack engineer. Build the **MVP of PlanMyDiet**, an AI-driven personal meal planning and automated grocery system for university students and young professionals in India.

The frontend must **match the attached Figma exports** (landing page, questionnaire, plan-ready screen, recipe details, weekly progress). Screens the design does not cover are listed in Section 19. Build those in the same visual language.

**Core user flow:**
Landing → 12-step questionnaire → "Plan is ready" generation screen → 7-day plan dashboard → recipe detail → consolidated grocery list → end-of-week progress and feedback → generate next week's plan.

**What makes this project different (keep these intact):**
1. Gemini returns **structured JSON** that is validated against a schema (Ajv).
2. Meals come from a **real Indian nutrition dataset (Kaggle, 1,014 dishes)** stored in MongoDB. Gemini *selects and arranges* dishes from it and does not invent them. **All calories and macros are computed by code from the dataset, never taken from the AI.** Recipe steps and ingredients are AI-generated for the selected dishes, validated, and cached.
3. Ingredients across all 21 meals are **normalized and deduplicated** into one grocery checklist.
4. Allergy and diet constraints are enforced by **server-side code**, never by trusting the AI.

---

## 2. Tech stack (fixed)

| Layer | Choice |
|---|---|
| Frontend | React 18 + Vite, React Router, Tailwind CSS, `lucide-react` icons |
| Backend | Node.js (LTS) + Express |
| Database | MongoDB (Atlas free tier) + Mongoose |
| AI | Google Gemini 2.5 Flash via the official **`@google/genai`** SDK (not the older `@google/generative-ai`). Keep the model name in an env var. |
| Validation | Ajv (JSON Schema) for AI output, `zod` or `express-validator` for request bodies |
| Fuzzy matching | `fuse.js` |
| Tests | Vitest/Jest + Supertest for backend core logic |

Use plain JavaScript or TypeScript. **Prefer TypeScript on both sides** if you can keep it simple.

---

## 3. MVP scope

**P0 (must ship):**
- Landing page
- 12-step questionnaire with progress bar, back/continue, and state persistence
- Server-side BMR/TDEE/macro calculation
- Dataset import, cleaning and AI-enrichment scripts (Section 9.2), and dish filtering
- Gemini plan generation with schema validation, retry, and a deterministic fallback
- Generation progress screen driven by real pipeline stages
- 7-day plan dashboard (3 meals per day, 21 meals)
- Recipe detail page
- Consolidated, deduplicated grocery checklist (checkable, copyable)
- "Mark as completed" per meal

**P1 (build if time allows):**
- Weekly Progress and Feedback page (completion %, macro achievement, dish ratings, comfort tags)
- Swap a single meal
- Generate Week 2 using feedback

**P2 (do NOT build now):**
- Login/signup (use an anonymous guest session, see Section 10)
- Real-time grocery pricing, payments, delivery integrations
- Habit streak gamification, push notifications, social features
- Image upload or fridge scanning

---

## 4. Design system (extract exact values from Figma)

Values below are approximated from the PNGs. **Use Figma Dev Mode / the images to confirm exact hex codes, radii, and spacing.** Put everything in Tailwind theme tokens, not hard-coded values.

- **Mood:** warm, calm, editorial, "mindful nutrition"
- **Background:** warm cream (about `#FDF8EC`); cards white; secondary surfaces beige (about `#F6F1E7`)
- **Primary:** deep forest green (about `#133626`) for buttons, headings, selected states, the progress bar
- **Accent:** terracotta/rust (about `#9C3F22`) for eyebrow labels, percentages, highlights and the "Generate Week 2" CTA
- **Selected-state tint:** light mint (about `#EEF8F1`) with a dark-green 1.5px border; unselected cards are beige with no border
- **Peach tint** for the third "Plan ready" card and alert strips
- **Typography:** headings in **Playfair Display** (some screens render with a fallback serif, so confirm in Figma); body in **Manrope**. Load both from Google Fonts with proper fallbacks.
- **Eyebrow label:** small uppercase, wide letter-spacing, terracotta, with a dot, inside a pill
- **Shape:** large radii (cards about 24–32px, buttons fully pill-shaped), soft shadows
- **Common shell for questionnaire pages:** sticky top bar (back arrow, logo "PlanMyDiet" with leaf icon, progress bar, `n / 12`, profile avatar), centered content, sticky bottom bar (reassurance text on the left, pill `CONTINUE →` on the right), footer with © and Privacy / Terms / Disclaimer
- Build **reusable components**: `Eyebrow`, `OptionCard` (single/multi select), `Chip`, `ProgressBar`, `StepLayout`, `StatCard`, `MacroCard`, `MealRow`, `PrimaryButton`, `SecondaryButton`, `SegmentedToggle` (cm/ft-in, kg/lbs), `Slider`
- Fully responsive (mobile first, since students use phones). Respect `prefers-reduced-motion`. Keyboard-accessible, visible focus rings, WCAG AA contrast.

---

## 5. Screens and routes

| Route | Screen | Source image | Notes |
|---|---|---|---|
| `/` | Landing | `Main.png` | Hero "Eat well. *Think less.*", CTA "Build my plan", "See how it works" scrolls to section. 3-step cards, habit-tracker preview, dark-green CTA block, scrolling ticker. |
| `/onboarding/:step` | Questionnaire steps 1–12 | `Main-1.png` + `Questionnaire 02–11` | See Section 6. |
| `/generating` | Plan is ready / progress | `Html___Body.png` | Four stages, progress %, final CTA "View Your 7-Day Plan". |
| `/plan` | 7-day dashboard | **not designed** | See Section 19. |
| `/meal/:mealId` | Meal and recipe details | `Recipe_Details.png` | A meal has 2–3 dishes. Show the meal title (dish names joined, e.g. "Dal Tadka + Chapati + Bhindi Sabzi"), total prep/cook time, the **combined** calories and macros in the design's nutrition box, then one section per dish (tabs or stacked) with its numbered steps and ingredients. Keep "Add to Grocery List", "Mark as Completed", "Next Recipe". |
| `/grocery` | Grocery checklist | **not designed** | Built from the "Ingredients & Grocery List" card style. |
| `/progress` | Weekly Progress and Feedback (P1) | `Weekly_Progress_Feedback_Page.png` | Completion %, 7-day rhythm grid, macro cards, feedback chips, dish satisfaction, "Generate Week 2 Plan". |

**Placeholder data must come from real data.** Replace these static marketing numbers in the design with real values or remove them:
"Over 850+ unique student recipes" (use the actual recipe count), "1,400+ chef-crafted substitutions", "32% metabolic impact", "$68 weekly saved", "14-Day Streak", "100% cooked at home". **Do not ship unverifiable health or savings claims.**

**Currency is INR (₹)**, not $.

---

## 6. Questionnaire spec (12 steps)

Store answers in one client-side store (Zustand or Context + reducer), persist to `localStorage`, and sync to the backend profile on the final step. The progress bar and `n / 12` label must be **dynamic** (the design shows "2 / 12" on every screen, which is placeholder).

| # | Question | Options / input | Stored field |
|---|---|---|---|
| 1 | What is your age? | 18–24, 25–34, 35–49, 50+ | `ageBracket` (use midpoints 21, 30, 42, 58 for calculation) |
| 2 | Biological sex | Female, Male, Non-binary, Prefer not to say | `sex` |
| 3 | Height | Slider 130–220 cm, cm ↔ ft/in toggle, quick chips 160/170/175/180/185. Always store cm. | `heightCm` |
| 4 | Current weight | Slider 40–140 kg, kg ↔ lbs toggle, chips 55/62/68/75/85. Always store kg. | `weightKg` |
| 5 | Primary goal | Lose weight, Gain weight, Maintain weight, Build muscle. Show live "Estimated caloric profile". | `goal` |
| 6 | Dietary framework | Vegetarian, Non-vegetarian, Vegan | `diet` |
| 7 | Allergies / foods to avoid | Multi-select chips (Peanuts, Shellfish, Dairy, Gluten, Soy, Tree Nuts, Eggs, Nightshades, Pork) + free-text custom add, "Clear all", skippable | `exclusions[]` |
| 8 | Flavors you enjoy | Multi-select. **Include "Warm Indian" pre-selected by default** and add "Regional Indian" options if the dataset has regions. Keep the other cards from the design. | `cuisines[]` |
| 9 | Daily activity level | Sedentary 1.2, Lightly active 1.375, Moderately active 1.55 (recommended), Very active 1.725 | `activityLevel` |
| 10 | Sleep | Under 6, 6–7, 7–8, 8+ hours | `sleepBracket` |
| 11 | Water intake | <1.5 L, 1.5–2.0, 2.0–3.0, 3.0+ | `waterBracket` |
| 12 | **Budget and cooking time** (*not in the design; create it in the same style*) | Daily food budget tiers in ₹ (e.g. ≤150, 150–250, 250–400, 400+), max cook time per meal (15 / 30 / 45 / 60 min) | `budgetTier`, `maxCookMins` |

Validation: you cannot continue without a selection (except allergies, which is skippable). Back arrow returns to the previous step with the answer preserved. Direct URL access to a later step with missing earlier answers redirects to the first incomplete step.

---

## 7. Nutrition calculations (backend, pure functions with unit tests)

- **BMR (Mifflin-St Jeor):** `10*kg + 6.25*cm − 5*age + s`, where `s = +5` for male, `−161` for female, `−78` for non-binary / prefer not to say (average, documented as an approximation).
- **TDEE** = BMR × activity factor (1.2 / 1.375 / 1.55 / 1.725).
- **Calorie target:** lose = TDEE − 500 (never below 1,200 kcal for female / 1,500 for male); maintain = TDEE; gain = TDEE + 400; build muscle = TDEE + 250.
- **Protein target (g/kg body weight):** lose 1.6, maintain 1.2, gain 1.4, build muscle 1.8. Fat about 25–30% of kcal. Carbs = remainder.
- **Per-meal split:** breakfast 25%, lunch 35%, dinner 30%, snack buffer 10% (MVP plans 3 meals/day).
- Return `{bmr, tdee, targetKcal, proteinG, carbsG, fatG}` and show them in the UI, labelled **"estimates, not medical advice"**.

Note: the design labels activity options "1.2x TDEE". These are activity multipliers applied to BMR. Relabel them "1.2× BMR" or just remove the suffix.

---

## 8. Architecture

Client-server. React talks only to the Express API. Only the backend talks to Gemini and MongoDB. The Gemini key must **never** reach the browser.

```
React (Vite) → Express API → [Profile calc] → [Dish candidate filter in MongoDB]
                           → [Gemini 2.5 Flash, JSON schema] → [Ajv validation + dataset verification] → [Nutrition computed from dataset]
                           → [Allergen/diet hard check] → [Ingredient normalize + dedupe] → MongoDB (plan, grocery)
```

---

## 9. Dataset and data models

### 9.1 Source dataset: Indian Food Nutrition (Kaggle `batthulavinay/indian-food-nutrition`)

File: `Indian_Food_Nutrition_Processed.csv`. **1,014 rows, 12 columns, no duplicate dish names.**

Columns: `Dish Name`, `Calories (kcal)`, `Carbohydrates (g)`, `Protein (g)`, `Fats (g)`, `Free Sugar (g)`, `Fibre (g)`, `Sodium (mg)`, `Calcium (mg)`, `Iron (mg)`, `Vitamin C (mg)`, `Folate (µg)`. Vitamin C and Folate are empty in 82 rows. All other columns are complete.

**What this dataset is:** a *nutrition reference*. It is the project's source of truth for calories and macros.
**What it is NOT:** it has **no ingredients, cooking steps, prep/cook time, serving size, diet type (veg/non-veg), course (breakfast/lunch/dinner), cuisine/region, images or price.** The values appear to be per 100 g (they are consistent with 4/4/9 kcal per g of carb/protein/fat). Confirm the basis and the source/licence on the Kaggle page, then record both in the README and the report.

**Problems found in the file (handle all of them):**
- It mixes real meals with drinks, soups, sauces, spice mixes, stocks, desserts and bakery items. A rough keyword exclusion leaves about 600 candidate rows. The enrichment step below decides the final eligible set.
- Names are inconsistent: 378 rows use the form `English name (Hindi name)`, some have trailing spaces, and there are typos (e.g. "Espreso coffee").
- Suspect values: 39 rows (mostly soups) where the kcal does not match the macros, and 127 rows with more than 40 g fat per 100 g. Many curries, pooris and koftas fall in that group, and some look too high to be realistic (e.g. a jackfruit sabzi at about 67 g fat per 100 g). Flag these. Do not trust them blindly.
- Sodium goes up to about 14,000 mg in soups and sauces. Do not show it as-is for a normal serving.

### 9.2 Seed and enrichment pipeline (offline scripts, idempotent, run once)

**Step A: import and clean.** Trim and normalize names, split `English (Hindi)` into `name` + `altNames[]`, create a unique `slug`, parse numbers. Compute `energyRatio = kcal / (4*carb + 4*protein + 9*fat)`. Set `dataQuality = "suspect"` when the ratio is outside 0.85–1.15 or fat is above 40 g per 100 g, otherwise `"ok"`. Suspect rows stay in the database but are **excluded from plans** unless a config flag allows them. Log counts imported, cleaned and flagged.

**Step B: AI enrichment (Gemini, structured output, temperature 0, about 40 dishes per call, validated with Ajv).** For every dish, add:
`kind` (`meal` | `side` | `snack` | `dessert` | `beverage` | `soup` | `sauce_condiment` | `ingredient_mix`), `courses[]` (`breakfast` | `lunch` | `dinner` | `snack`), `mealRole` (`complete` | `base` | `main` | `side` | `none`), `diet` (`vegan` | `vegetarian` | `eggetarian` | `non_vegetarian`), `allergenTags[]`, `servingGrams`, `servingLabel`, `prepMins`, `cookMins`, `costBand` (1–4), `mainIngredients[]`, `cuisineRegion`, `confidence` (0–1).
- Also run a **rule-based keyword classifier** for diet and allergens (chicken/fish/mutton/prawn/meat → non-veg, egg → eggetarian, paneer/milk/curd/ghee/butter/cream → dairy, wheat/atta/maida/suji/roti → gluten, peanut, tree nuts, soy, pork, nightshades, and so on). **If AI and rules disagree, keep the stricter result.**
- Rows with `confidence < 0.7` are marked `needsReview`. Manually review all of them **plus a random 10% sample**, and report the AI labeling accuracy in the project report.
- Role meanings: `complete` stands alone (khichdi, poha, upma, dosa, pulao), `base` is a staple (roti, rice, paratha, bread), `main` is eaten with a base (dal, curry, egg/paneer/chicken dish), `side` is a vegetable, raita or salad. Only dishes with `kind` `meal` or `side`, a course and a role other than `none` are eligible for plans. `kind = "snack"` can be used later for a snack feature.

**Serving size (one person only).** The dataset has no serving sizes, so every dish gets **one standard adult serving**, stored as `servingGrams` (e.g. 150 g) and a human-readable `servingLabel` (e.g. "1 katori", "2 rotis", "1 bowl"). Do not leave this to the AI alone:
- Create a reviewable reference file `data/serving_sizes.csv` that maps dish *types* (roti/paratha, rice/pulao, dal, sabzi/curry, idli/dosa, poha/upma, sandwich, egg dishes, paneer dishes, and so on) to a standard gram range, taken from a documented Indian reference such as ICMR-NIN portion guidance. Cite the reference in the README and the report.
- Gemini may *propose* a value per dish, but it is **clamped to the range for that dish type** and flagged `needsReview` if it falls outside it.
- Manually check the final servings for the sample reviewed in Step B.
- Nutrition per serving = `per100g × servingGrams / 100`. Show it as **"per serving (1 person)"** and as approximate.

**Step C: recipe details (generated lazily, then cached).** The dataset has no recipe text, so when a dish is first chosen for a plan, ask Gemini for a recipe **for exactly 1 serving** (`servings` is always 1 and the ingredient weights must roughly match `servingGrams`) with `ingredients[{name, qty, unit}]` and `steps[{title, text, mins}]` for **that exact dish name**. Validate with Ajv, re-check allergens and exclusions on the generated ingredients, and store the result in `dish.recipe` with `recipeSource: "ai_generated"`. Later users reuse the cached copy. Add a script (`pregenerateRecipes`) that pre-generates recipes for all eligible dishes in batches of about 10, so plan generation mostly reads from the cache and does not hit rate limits during the demo.

**Nutrition shown to users is always computed by code from the dataset:**
`kcal = per100g.kcal × servingGrams / 100` (same for protein, carbs, fat, fibre). Label it "Nutrition: from dataset". Label recipe steps and ingredient quantities "AI-generated recipe". The AI never supplies nutrition numbers.

### 9.3 Data models (Mongoose)

- **Dish** (seeded from the CSV, then enriched): `name`, `altNames[]`, `slug`, `per100g {kcal, carbG, proteinG, fatG, sugarG, fibreG, sodiumMg, calciumMg, ironMg, vitCMg, folateUg}`, `dataQuality`, `energyRatio`, enrichment fields from Step B (`kind`, `courses[]`, `mealRole`, `diet`, `allergenTags[]`, `servingGrams`, `servingLabel`, `prepMins`, `cookMins`, `costBand`, `mainIngredients[]`, `cuisineRegion`, `confidence`, `needsReview`), optional `recipe {servings, ingredients[], steps[]}`, `recipeSource`, `source {dataset, file, importedAt}`.
  Indexes: `kind`, `courses`, `diet`, `allergenTags`, `dataQuality`, text index on `name` and `altNames`.
- **Profile**: `guestId`, all questionnaire fields, computed `targets`, timestamps.
- **Plan**: `profileId`, `weekNumber`, `startDate`, `days[7] { dayIndex, theme, meals[3] { mealId, slot, comboId, items[2–3] { dishId, role, servingGrams, kcal, proteinG, carbsG, fatG, fibreG }, totals { kcal, proteinG, carbsG, fatG, fibreG }, status: "planned"|"completed"|"skipped", rating? }, dayTotals }`, `grocery[]`, `generationMeta {model, attempts, usedFallback}`.
- **Feedback**: `planId`, `sensationTags[]`, `budgetTimeComfort`, `dishRatings[] {dishId, verdict: "cook_again"|"swap"}`.
- **GenerationJob**: `planId?`, `stage` (1–4), `status`, `error?`. Used for real progress on the generating screen.

Custom free-text exclusions (from the allergy step) are fuzzy-matched against `name`, `altNames`, `mainIngredients` and the generated recipe ingredients.

---

## 10. API (REST, JSON, prefix `/api`)

Use an **anonymous guest session**: the client generates a UUID `guestId`, stored in localStorage and sent in an `X-Guest-Id` header. No login in the MVP.

| Method + path | Purpose |
|---|---|
| `POST /profile` | Validate and save answers, return computed targets |
| `POST /plans/generate` | Start generation, return `{jobId}` immediately |
| `GET /jobs/:jobId` | Return `{stage, status, planId?}` (the client polls every 1–2 s) |
| `GET /plans/:planId` | Full plan with recipe summaries |
| `GET /plans/:planId/grocery` | Consolidated grocery list |
| `PATCH /plans/:planId/grocery/:itemId` | Toggle `checked` |
| `GET /meals/:mealId` | Meal detail: dishes, per-dish recipe and nutrition, combined totals |
| `PATCH /plans/:planId/meals/:mealId` | Set status (completed/skipped) |
| `POST /plans/:planId/meals/:mealId/swap` (P1) | Replace one meal with another candidate that satisfies all constraints |
| `POST /plans/:planId/feedback` (P1) | Save feedback |
| `GET /plans/:planId/progress` (P1) | Completion %, macro achievement vs. target, rhythm grid |
| `POST /plans/next` (P1) | Generate week N+1 using feedback |

Security basics: `helmet`, `cors` restricted to the frontend origin, rate-limit `/plans/generate` (e.g. 5/hour per guest), request-body validation, centralized error handler, no stack traces in responses, secrets only in env vars.

---

## 11. AI generation pipeline (the core of the project)

**Meal composition (decided): every meal is 2 or 3 dishes, one standard serving each, for one person.** Dish roles come from the enrichment step (`mealRole`): `complete` (stands alone, e.g. khichdi, poha, upma, dosa, pulao), `base` (roti, rice, paratha, bread), `main` (dal, curry, egg/paneer/chicken dish eaten with a base) and `side` (vegetable, raita, salad). Allowed meal shapes: **`base` + `main`**, **`base` + `main` + `side`**, **`complete` + `side`**, or **`complete` + `main`** (for breakfast, e.g. poha + egg dish). Meal and day nutrition are always the **sum of the dishes' dataset-based values**.

1. **Build candidate meals (code, not AI).**
   a. *Eligible dishes:* `Dish` where `kind` is `meal` or `side`, `dataQuality = "ok"`, the slot is in `courses`, `diet` is compatible with the user's choice, **no `allergenTags` intersect `exclusions`**, no fuzzy match with custom exclusions, `prepMins + cookMins ≤ maxCookMins` and `costBand ≤ budgetTier`. Diet compatibility: **Vegetarian = vegan + vegetarian + eggetarian** (the design's Vegetarian card includes dairy and eggs), **Vegan = vegan only**, **Non-vegetarian = all**.
   b. *Combine into meals* using the allowed shapes above. No duplicate dish inside a meal. The meal's time is the **sum** of its dishes' prep and cook minutes and must stay within `maxCookMins`. Compute each meal's totals (`kcal`, `proteinG`, `carbsG`, `fatG`, `fibreG`) from `per100g × servingGrams / 100`.
   c. *Score and keep* the **top ~30 meals per slot** by closeness to that slot's kcal and protein target, cuisine match and cost, while limiting how often any single dish appears across the kept meals (variety). Give each a `comboId`.
   d. If a slot has fewer than 10 candidate meals, relax budget first, then cook time, **never allergens or diet**. If the daily calorie target cannot be reached with the available meals, the UI shows "closest achievable plan" instead of failing.
2. **Ask Gemini to arrange the week.** Send only compact lists `{comboId, dishNames[], kcal, proteinG, minutes, mainIngredients[]}` per slot plus the daily targets. Instruct it to choose exactly 7×3 meals **using only the provided `comboId`s**, never repeat a `comboId` in the week, use any single dish at most 3 times, keep each day's total close to the daily target, prefer overlapping ingredients across days, and give each day a short theme. Use `responseMimeType: "application/json"` with the schema below, low temperature (about 0.4) and a low or zero thinking budget.
3. **Validate.** (a) Ajv check. (b) Every `comboId` exists **and belongs to that slot**. (c) Exactly 7 days × 3 slots. (d) No repeated `comboId`. (e) Re-run the allergen and diet check on every dish in the chosen meals. On failure retry once, passing the errors back to Gemini. Handle `429`/`503` with exponential backoff. **All nutrition is computed by code from the dataset; the AI returns no nutrition numbers.**
4. **Fallback.** If it still fails, build the plan **deterministically**: for each day pick the combination of breakfast, lunch and dinner whose total is closest to the daily target, with a no-repeat rule. Set `usedFallback: true`. The user always gets a plan.
5. **Recipe details.** Collect the unique dishes in the plan (about 30–50), load cached `dish.recipe`, and generate the missing ones in batches of about 10 dishes per Gemini call (Section 9.2, Step C). Re-check allergens and exclusions on the generated ingredients. If a generated recipe contains an excluded ingredient, regenerate once with an explicit instruction, and if it still fails, replace that meal with the next best candidate meal. Because plans need many recipes, run the optional **pre-generation script** (Section 9.2) for the eligible dishes before the demo.
6. **Grocery list** (Section 12), then save and mark the job complete.
7. Update `GenerationJob.stage` at each step: 1 Understanding preferences, 2 Matching meals to goals, 3 Building 7-day plan, 4 Preparing grocery list. The generating screen shows the real stage.

**Plan response schema (Gemini + Ajv).** Gemini's `responseSchema` accepts only a subset of JSON Schema, so keep it simple for Gemini and enforce the strict rules (valid ids, slot match, no repeats) in Ajv and code.

```json
{
  "type": "object",
  "required": ["days"],
  "properties": {
    "days": {
      "type": "array", "minItems": 7, "maxItems": 7,
      "items": {
        "type": "object",
        "required": ["day", "meals"],
        "properties": {
          "day": { "type": "integer", "minimum": 1, "maximum": 7 },
          "theme": { "type": "string" },
          "meals": {
            "type": "array", "minItems": 3, "maxItems": 3,
            "items": {
              "type": "object",
              "required": ["slot", "comboId"],
              "properties": {
                "slot": { "type": "string", "enum": ["breakfast", "lunch", "dinner"] },
                "comboId": { "type": "string" }
              }
            }
          }
        }
      }
    }
  }
}
```

**Recipe response schema (Step C, batched):**

```json
{
  "type": "object",
  "required": ["recipes"],
  "properties": {
    "recipes": {
      "type": "array",
      "items": {
        "type": "object",
        "required": ["dishId", "servings", "ingredients", "steps"],
        "properties": {
          "dishId": { "type": "string" },
          "servings": { "type": "integer", "minimum": 1 },
          "ingredients": {
            "type": "array",
            "items": {
              "type": "object",
              "required": ["name", "qty", "unit"],
              "properties": {
                "name": { "type": "string" },
                "qty": { "type": "number" },
                "unit": { "type": "string", "enum": ["g", "kg", "ml", "l", "tsp", "tbsp", "cup", "piece", "pinch"] }
              }
            }
          },
          "steps": {
            "type": "array",
            "items": {
              "type": "object",
              "required": ["title", "text", "mins"],
              "properties": {
                "title": { "type": "string" },
                "text": { "type": "string" },
                "mins": { "type": "integer" }
              }
            }
          }
        }
      }
    }
  }
}
```

**Never send personal identifiers to Gemini.** Send only the anonymous numeric profile and preferences.

---

## 12. Grocery consolidation (deterministic algorithm, with unit tests)

Input is the **structured ingredient list from each chosen dish's cached recipe** (`{name, qty, unit}`), (always 1 serving per dish; a dish that appears in several meals is counted each time). Because the quantities are already structured, no free-text quantity parsing is needed.

1. Gather all ingredients from every dish in the plan (about 50 dish servings).
2. **Normalize names:** lowercase; strip descriptors (chopped, diced, crumbled, fresh, small, medium, finely, to taste); singularize; apply a synonym map (capsicum = bell pepper, coriander leaves = cilantro, curd = yogurt = dahi, cottage cheese = paneer, brinjal = eggplant, etc.).
3. **Fuzzy-group** near-duplicates with `fuse.js` (conservative threshold, so "red onion" and "onion" merge but "coconut milk" and "milk" do not).
4. **Convert and sum units** within a family (g↔kg, ml↔l, tsp↔tbsp↔cup). Never add across incompatible families (g + cups); list them separately. Treat `piece` and `pinch` as separate families.
5. **Categorize** (Produce, Dairy, Grains and Flours, Spices, Pantry, Protein/Legumes, Other) and sort.
6. Return `[{id, name, qty, unit, category, usedInMeals[], checked}]`.

Since quantities are AI-generated, show a small note: "Quantities are estimates, adjust to taste."

UI: grouped checklist, per-item check state saved to the backend, progress count, "Copy list" and "Print" buttons.

---

## 13. UX behaviors to implement

- **Loading:** skeletons for the dashboard, the real staged progress on `/generating`.
- **Errors:** friendly messages for network failure, Gemini rate limit ("Our planner is busy, retrying…"), validation failure fallback notice, with a Retry button.
- **Empty states:** no plan yet → CTA to start the questionnaire.
- **Allergy honesty:** the design says "Allergy-safe". Show **"Filtered for your exclusions"** and a short disclaimer ("Always check labels; this is not medical advice"). A footer link goes to a Disclaimer page.
- **Data honesty labels:** nutrition numbers say "from dataset", recipe steps and ingredient quantities say "AI-generated". Dishes flagged `suspect` never appear.
- **Meal page:** "Back to Plan" returns to the same day; "Next Recipe" goes to the next meal in the plan order; "Mark as Completed" updates status optimistically.
- **Landing "Today's blueprint" card** uses a sample plan day (static is fine, clearly sample data).

---

## 14. Quality, testing, and docs

- Unit tests: BMR/TDEE/macros, CSV cleaning and quality flags, allergen/diet classification (rules and AI-vs-rules conflict handling), nutrition computation from `per100g × grams`, ingredient normalizer/merger, schema validation (valid and invalid cases), unit conversion, candidate filtering.
- Integration test: `POST /plans/generate` with a **mocked Gemini** (success, malformed JSON, hallucinated dishId, 429) proving the fallback path works.
- Seed script is idempotent. It logs how many rows were imported, skipped, and why.
- README with setup, env vars, how to seed, architecture diagram, and the API list.
- Lint and format (ESLint + Prettier). No `console.log` in committed code except the logger.

---

## 15. Folder structure

```
planmydiet/
├─ client/                 # Vite + React
│  └─ src/
│     ├─ components/ (ui/, layout/, onboarding/, plan/, grocery/)
│     ├─ pages/ (Landing, Onboarding, Generating, Plan, Recipe, Grocery, Progress)
│     ├─ store/            # questionnaire + session state
│     ├─ lib/ (api.ts, units.ts)
│     └─ styles/ (tokens, tailwind)
├─ server/
│  └─ src/
│     ├─ config/ (env, db)
│     ├─ models/ routes/ controllers/ middleware/
│     ├─ services/ (nutrition, candidates, gemini, planValidator, grocery, allergens)
│     ├─ schemas/ (planResponse.schema.json)
│     ├─ scripts/ (importDishes, enrichDishes, pregenerateRecipes, report)
│     └─ tests/
├─ data/                   # raw Kaggle CSV (gitignored if large)
└─ README.md
```

---

## 16. Environment variables

```
# server/.env
PORT=5000
MONGODB_URI=
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash
CLIENT_ORIGIN=http://localhost:5173

# client/.env
VITE_API_BASE_URL=http://localhost:5000/api
```

Provide `.env.example` files. Never commit real keys.

---

## 17. Build order (stop and demo after each phase)

1. **Setup:** monorepo, Vite + Tailwind with design tokens and fonts, Express + Mongo connection, health route, lint/test tooling.
2. **Design system and static screens:** reusable components, landing page, the shared questionnaire layout, and all 12 steps working with local state. Pixel-compare against the PNGs.
3. **Data and logic:** import `Indian_Food_Nutrition_Processed.csv`, clean it, flag suspect rows, run the Gemini enrichment (Step B) and the rule-based classifier, produce a short report (counts per `kind`, `diet`, course, number needing review), review a sample, then build the nutrition calculator and candidate filter, all with tests. **Stop here and show me the report before building the AI pipeline.**
4. **AI pipeline:** Gemini service with schema, validation, retry, fallback, job stages, `/plans/generate`.
5. **Plan experience:** generating screen, dashboard, recipe detail, mark-complete.
6. **Grocery:** normalizer/merger with tests, grocery page.
7. **P1 (if time):** progress/feedback page, swap meal, week 2 generation.
8. **Hardening:** error states, responsive pass, accessibility pass, README, demo seed data, deployment notes (Vercel/Netlify for client, Render/Railway for server).

---

## 18. Acceptance criteria

- A new user can go from landing to a validated 7-day plan and a grocery list without errors.
- Selecting **Vegetarian + Peanuts + Shellfish** never yields a recipe containing those, verified by an automated test.
- Every meal in a saved plan has 2–3 dishes in an allowed shape, every `dishId` exists in the database, each dish's nutrition equals `per100g × servingGrams / 100`, and meal and day totals equal the sums (automated test).
- Day totals are within about ±15% of the calorie target for the standard test profiles, otherwise the UI shows "closest achievable plan".
- Dishes marked `suspect`, or whose `kind` is not `meal`, never appear in a plan.
- An enrichment report exists with the manual-review accuracy figure.
- Killing the Gemini call (bad key / timeout) still produces a plan via the fallback, with a visible notice.
- The grocery list has no obvious duplicates (e.g. "onion", "red onion, diced", "onions" collapse into one line).
- The UI matches the Figma screens at 1280px and 390px widths.
- The API key is not present anywhere in the client bundle.
- Lighthouse accessibility score ≥ 90 on landing and questionnaire pages.

---

## 19. Gaps in the design: decisions I need you to make (or follow these defaults)

1. **Questionnaire has 11 designed screens but the progress bar says 12.** Add a 12th step for **budget and cooking time** (the synopsis requires both), in the same card style.
2. **No dashboard design.** Build `/plan` as: header with week range and calorie/protein summary, 7-day tab strip (Mon–Sun), 3 meal rows per day styled like the landing page's habit-tracker rows (time, title made of the dish names, kcal pill, protein pill, completion check) and a day total versus target, plus a "Grocery list" button.
3. **No grocery page design.** Reuse the "Ingredients & Grocery List" card style from the recipe page, grouped by category.
4. **Food imagery:** the dataset has no photos at all. Use a small set of neutral placeholder illustrations per course. Do **not** hotlink random web images.
5. **Placeholder marketing copy:** see Section 5. Replace with real numbers or remove.
6. **Cuisine step** shows Mediterranean/East Asian/Nordic cards. The dataset is mostly Indian, with some continental items (pasta, sandwiches, Spanish rice). Keep "Warm Indian" as the default, map cards to the enriched `cuisineRegion` field, and **hide any card with fewer than about 15 eligible meals**.
7. **No auth.** Guest session only for the MVP.
8. **The dataset is nutrition-only** (Section 9.1). Recipe steps and ingredient quantities are AI-generated, so the report must not call them "verified". If a recipe dataset (ingredients and instructions) is added later, match its names to `Dish.name` with fuzzy matching and prefer it over AI-generated recipes.
9. **Per-100 g assumption:** confirm the unit on the Kaggle page. If the values turn out to be per serving, skip the scaling in Section 9.2.
10. **Meal composition (decided):** 2–3 dishes per meal, one standard serving each, one person (Section 11). Nutrition is always the sum of dataset-based values.

When a requirement is ambiguous, pick the simplest option consistent with this document, state the assumption in the PR/commit message, and continue.
