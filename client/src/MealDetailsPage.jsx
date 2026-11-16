import React, { useState } from 'react';
import { extractMealIngredients } from './groceryUtils';
import './MealDetailsPage.css';

function cleanDishName(name) {
  if (!name) return '';
  return String(name).replace(/\s*\([^)]*\)/g, '').trim();
}

function getPrimaryDishName(meal, customTitle = '') {
  if (customTitle) return cleanDishName(customTitle);
  if (!meal?.items?.length) return 'Nutrient Balanced Meal';
  const mainDish = meal.items.find(x => x.role === 'main' || x.role === 'complete') || meal.items[0];
  return cleanDishName(mainDish?.name || 'Meal');
}

export default function MealDetailsPage({
  meal,
  dayIdx = 0,
  dayName = 'Monday',
  diet = 'veg',
  onBack,
  isCompleted = false,
  onToggleCompleted,
  onNextMeal,
  onGrocery,
  onAddMealToGrocery,
  isMealInGrocery,
  foodLog = null,
  onOpenLogModal
}) {
  const [toastMsg, setToastMsg] = useState('');

  if (!meal) return null;

  const mealKey = `${dayIdx}-${meal.slot}`;
  const isAlreadyInGrocery = isMealInGrocery ? isMealInGrocery(mealKey) : false;

  const slot = meal.slot || 'dinner';
  const slotFormatted = slot.charAt(0).toUpperCase() + slot.slice(1);

  // Meal title
  const cleanNames = (meal.items || []).map(x => cleanDishName(x.name));
  const mealTitle =
    cleanNames.length > 1
      ? `${cleanNames[0]} with ${cleanNames.slice(1).join(' & ')}`
      : cleanNames[0] || 'Nutrient Balanced Meal';

  // Find dish types for cooking steps
  const mainDish = meal.items?.find(x => x.role === 'main' || x.role === 'complete') || meal.items?.[0];
  const baseDish = meal.items?.find(x => x.role === 'base');
  const sideDish = meal.items?.find(x => x.role === 'side');

  const mainName = cleanDishName(mainDish?.name) || 'Main Dish';
  const baseName = cleanDishName(baseDish?.name) || 'Roti / Rice';
  const sideName = cleanDishName(sideDish?.name) || 'Salad / Accompaniment';

  // Macros
  const kcal = Math.round(meal.totals?.kcal || 0);
  const protein = Math.round(meal.totals?.proteinG || 0);
  const carbs = Math.round(meal.totals?.carbsG || (kcal * 0.5) / 4);
  const fat = Math.round(meal.totals?.fatG || (kcal * 0.25) / 9);
  const fiber = Math.round(carbs * 0.18 || 7);
  const proteinCalPercent = kcal > 0 ? Math.round((protein * 4 / kcal) * 100) : 20;

  // Nutritional selection rationale based on meal slot & profile
  const getSlotRationale = () => {
    switch (slot) {
      case 'breakfast':
        return `Energizing Morning Fuel: Formulated with complex carbohydrates and ${protein}g bioavailable protein to replenish glycogen, stabilize morning cortisol, and provide sustained focus without blood sugar spikes.`;
      case 'lunch':
        return `Midday Metabolic Anchor: Supplies ${kcal} balanced calories with steady-release carbohydrates to prevent post-meal fatigue, power your afternoon activity, and maintain healthy glycemic control.`;
      case 'dinner':
      default:
        return `Evening Restorative Balance: Thoughtfully proportioned at ${kcal} calories and ${protein}g protein to foster muscle repair and cellular recovery overnight without causing digestive heaviness before sleep.`;
    }
  };

  const dietLabel = {
    veg: 'Vegetarian',
    vegan: 'Vegan',
    nonveg: 'Non-Vegetarian',
    eggetarian: 'Eggetarian'
  }[diet] || 'Plant-Forward';

  // Dynamic cooking steps
  const COOKING_STEPS = [
    {
      step: 1,
      title: 'Aroma Tempering',
      time: '2 mins',
      desc: 'Heat a small dash of cold-pressed oil over medium heat. Crackle cumin or mustard seeds, then gently sauté aromatics until translucent and fragrant.'
    },
    {
      step: 2,
      title: 'Vegetable & Spice Infusion',
      time: '4 mins',
      desc: 'Add seasonal vegetables alongside ground turmeric, coriander, and mild spices. Cook on low heat to preserve vital micronutrients and release deep flavors.'
    },
    {
      step: 3,
      title: `${mainName} Simmer`,
      time: '5 mins',
      desc: `Incorporate fresh ${mainName.toLowerCase()}. Simmer briefly on gentle heat so flavors marry thoroughly while maintaining ideal texture and bioavailability.`
    },
    {
      step: 4,
      title: `Pair with ${baseName} & Plate`,
      time: '2 mins',
      desc: `Warm ${baseName.toLowerCase()} evenly on a dry griddle. Plate warm alongside ${sideName.toLowerCase()} for a wholesome, mindful meal.`
    }
  ];

  // Exact 1-serving ingredient list matching grocery calculation
  const ingredientsList = extractMealIngredients(meal, dayName, mealKey);

  const handleAddGrocery = () => {
    if (isAlreadyInGrocery) {
      if (onGrocery) {
        onGrocery();
      }
      return;
    }

    if (onAddMealToGrocery) {
      onAddMealToGrocery({
        mealId: mealKey,
        slot: meal.slot,
        dayIdx,
        dayName,
        meal
      });
    }
    setToastMsg('Ingredients added to your grocery list.');
    setTimeout(() => {
      setToastMsg('');
    }, 3500);
  };

  return (
    <div className="mdp-wrapper">
      <div className="mdp-container">
        {/* Top Back to Plan Pill */}
        <div>
          <button className="mdp-top-back-btn" onClick={onBack} title="Back to Plan">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
            <span>Back to Plan</span>
          </button>
        </div>

        {/* Sub-Header Row: ← Back to Dashboard | • Monday · Dinner */}
        <div className="mdp-subheader-row">
          <button className="mdp-breadcrumb-link" onClick={onBack}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
            <span>Back to Dashboard</span>
          </button>

          <div className="mdp-slot-tag">
            <span className="mdp-bullet-dot" />
            <span>{dayName} · {slotFormatted}</span>
          </div>
        </div>

        {/* Recipe Title & Slot Subtitle */}
        <div className="mdp-title-section">
          <span className="mdp-slot-kicker">{slotFormatted} Recommendation</span>
          <h1 className="mdp-recipe-title">{mealTitle}</h1>
        </div>

        {/* Why This Meal Was Selected Highlight Card */}
        <div className="mdp-selection-card">
          <div className="mdp-selection-header">
            <div className="mdp-selection-badge">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 16v-4" />
                <path d="M12 8h.01" />
              </svg>
              <span>Why this meal was selected</span>
            </div>
            <span className="mdp-selection-target-tag">{dietLabel} · {kcal} kcal target</span>
          </div>

          <p className="mdp-selection-lead">{getSlotRationale()}</p>

          <div className="mdp-selection-pillars">
            <div className="mdp-selection-pillar">
              <div className="mdp-pillar-dot green" />
              <div className="mdp-pillar-body">
                <strong>Protein Optimization:</strong> Provides {protein}g protein ({proteinCalPercent}% of energy) for tissue repair and high satiety.
              </div>
            </div>
            <div className="mdp-selection-pillar">
              <div className="mdp-pillar-dot amber" />
              <div className="mdp-pillar-body">
                <strong>Fiber & Digestion:</strong> Rich in dietary fiber ({fiber}g) to support gut microbiome balance and smooth glucose absorption.
              </div>
            </div>
            <div className="mdp-selection-pillar">
              <div className="mdp-pillar-dot dark" />
              <div className="mdp-pillar-body">
                <strong>Culinary Synergy:</strong> Combines fresh {mainName} with {baseName || sideName} tailored to your daily nutritional blueprint.
              </div>
            </div>
          </div>
        </div>

        {/* 3-Column Meta Strip: Prep Time | Cook Time | Servings */}
        <div className="mdp-meta-strip">
          <div className="mdp-meta-col">
            <span className="mdp-meta-label">PREP TIME</span>
            <span className="mdp-meta-val">10 mins</span>
          </div>
          <div className="mdp-meta-col">
            <span className="mdp-meta-label">COOK TIME</span>
            <span className="mdp-meta-val">15 mins</span>
          </div>
          <div className="mdp-meta-col">
            <span className="mdp-meta-label">SERVINGS</span>
            <span className="mdp-meta-val">1x</span>
          </div>
        </div>

        {/* Macro Overview Card */}
        <div className="mdp-macro-card">
          <div className="mdp-macro-top">
            <span className="mdp-cal-number">{kcal}</span>
            <span className="mdp-cal-label">Total Calories (kcal)</span>
          </div>

          <div className="mdp-macro-cols">
            <div className="mdp-macro-col">
              <span className="mdp-submacro-label">PROTEIN</span>
              <span className="mdp-submacro-val">{protein}g</span>
            </div>
            <div className="mdp-macro-col">
              <span className="mdp-submacro-label">CARBS</span>
              <span className="mdp-submacro-val">{carbs}g</span>
            </div>
            <div className="mdp-macro-col">
              <span className="mdp-submacro-label">FATS</span>
              <span className="mdp-submacro-val">{fat}g</span>
            </div>
            <div className="mdp-macro-col">
              <span className="mdp-submacro-label">DIETARY FIBER</span>
              <span className="mdp-submacro-val">{fiber}g</span>
            </div>
          </div>
        </div>

        {/* Section 1: Cooking Steps */}
        <h2 className="mdp-section-title">Preparation Steps</h2>
        <div className="mdp-steps-list">
          {COOKING_STEPS.map(st => (
            <div key={st.step} className="mdp-step-card">
              <div className="mdp-step-badge">{st.step}</div>
              <div className="mdp-step-body">
                <div className="mdp-step-head">
                  <span className="mdp-step-title">{st.title}</span>
                  <span className="mdp-step-time">{st.time}</span>
                </div>
                <p className="mdp-step-desc">{st.desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Section 2: Ingredients & Grocery List */}
        <div className="mdp-ing-head-row">
          <div>
            <h2 className="mdp-section-title" style={{ margin: 0 }}>
              Ingredients & Grocery List
            </h2>
            <div className="mdp-ing-subtitle">Exact portions for 1 serving</div>
          </div>
          <button
            className={`mdp-add-grocery-btn ${isAlreadyInGrocery ? 'added' : ''}`}
            onClick={handleAddGrocery}
            title={isAlreadyInGrocery ? 'Click to view Grocery List' : 'Add ingredients to Grocery List'}
          >
            {isAlreadyInGrocery ? (
              <>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <span>Added to Grocery List</span>
                {onGrocery && <span className="mdp-btn-view-tag">· View</span>}
              </>
            ) : (
              <>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                <span>Add to Grocery List</span>
              </>
            )}
          </button>
        </div>

        {/* Toast Notification */}
        {toastMsg && (
          <div className="mdp-toast-notification">
            <div className="mdp-toast-content">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              <span>{toastMsg}</span>
            </div>
            {onGrocery && (
              <button className="mdp-toast-action-btn" onClick={onGrocery}>
                Open List →
              </button>
            )}
          </div>
        )}

        <div className="mdp-ing-card">
          {ingredientsList.map((ing, i) => (
            <div key={i} className="mdp-ing-row">
              <div className="mdp-ing-left">
                <div className="mdp-ing-check-box">
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </div>
                <div className="mdp-ing-text-block">
                  <span className="mdp-ing-name">{ing.name}</span>
                  <span className="mdp-ing-cat-badge">{ing.category}</span>
                </div>
              </div>
              <span className="mdp-ing-qty">{ing.baseQty} {ing.unit}</span>
            </div>
          ))}
        </div>

        {/* Bottom Action Bar */}
        <div className="mdp-bottom-bar">
          <button
            className={`mdp-done-btn ${foodLog || isCompleted ? 'completed' : ''}`}
            onClick={() => {
              if (onOpenLogModal) {
                onOpenLogModal(meal, foodLog);
              } else if (onToggleCompleted) {
                onToggleCompleted();
              }
            }}
            title={foodLog ? 'Click to edit logged servings or dish' : 'Log this meal'}
          >
            {foodLog || isCompleted ? (
              <>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <span>{foodLog ? `Logged (${foodLog.servings}x · ${Math.round(foodLog.totals?.kcal || 0)} kcal)` : 'Completed'}</span>
              </>
            ) : (
              <>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="9" />
                </svg>
                <span>Log Meal Intake</span>
              </>
            )}
          </button>

          <button className="mdp-next-btn" onClick={onNextMeal}>
            <span>Next Recipe</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="5" y1="12" x2="19" y2="12" />
              <polyline points="12 5 19 12 12 19" />
            </svg>
          </button>
        </div>

        {/* Footer */}
        <footer className="mdp-footer">
          <div>
            <strong>PlanMyDiet</strong> © 2024 Mindful Nourishment. Crafted with culinary intention.
          </div>
        </footer>
      </div>
    </div>
  );
}
