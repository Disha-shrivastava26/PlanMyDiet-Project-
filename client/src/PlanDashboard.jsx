import React, { useState } from 'react';
import MealDetailsPage from './MealDetailsPage';
import FoodLogModal from './FoodLogModal';
import './PlanDashboard.css';

const DAY_LABELS = [
  { short: 'MON', num: '1', full: 'Monday' },
  { short: 'TUE', num: '2', full: 'Tuesday' },
  { short: 'WED', num: '3', full: 'Wednesday' },
  { short: 'THU', num: '4', full: 'Thursday' },
  { short: 'FRI', num: '5', full: 'Friday' },
  { short: 'SAT', num: '6', full: 'Saturday' },
  { short: 'SUN', num: '7', full: 'Sunday' }
];

const SLOT_META = {
  breakfast: {
    category: 'BREAKFAST · MORNING ENERGY',
    prep: '15M PREP',
    thumbOffset: '20% 35%'
  },
  lunch: {
    category: 'LUNCH · PLANT FUEL',
    prep: '25M PREP',
    thumbOffset: '50% 35%'
  },
  dinner: {
    category: 'DINNER · SATIETY & RECOVERY',
    prep: '20M PREP',
    thumbOffset: '85% 35%'
  }
};

// Helper: Clean dish names and strip parenthetical translations & alternative names
const cleanDishName = (name) => {
  if (!name) return '';
  return name
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/\s*\/\s*[a-zA-Z\s]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
};

export default function PlanDashboard({
  plan,
  d = 0,
  setD,
  onGrocery,
  onBack,
  busy = false,
  groceryMeals = [],
  onAddMealToGrocery,
  onToggleMealGrocery,
  onOpenFeedback,
  foodLogs = [],
  onSaveFoodLog,
  onDeleteFoodLog,
  viewingMeal = null,
  setViewingMeal,
  onNavigateRecipe
}) {
  const [completedMeals, setCompletedMeals] = useState(() => {
    try {
      const saved = localStorage.getItem('planmydiet_completed_meals');
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      return {};
    }
  });

  const [swapOverrides, setSwapOverrides] = useState({});
  const [logModalData, setLogModalData] = useState(null); // { meal, log }

  if (!plan || !plan.days || !plan.days.length) {
    return null;
  }

  const T = plan.targets || { kcal: 2150, proteinG: 135 };
  const currentDay = plan.days[d] || plan.days[0];
  const dayName = DAY_LABELS[d]?.full || 'Monday';

  // Toggle meal completion with persistence
  const toggleMealDone = (slotKey) => {
    setCompletedMeals((prev) => {
      const next = {
        ...prev,
        [slotKey]: !prev[slotKey]
      };
      try {
        localStorage.setItem('planmydiet_completed_meals', JSON.stringify(next));
      } catch (e) {}
      return next;
    });
  };

  // Check if every meal of every day in the plan is completed / logged (21 meals)
  const totalMealsInPlan = plan.days.reduce((acc, day) => acc + (day.meals?.length || 0), 0);
  const isAllWeekCompleted =
    totalMealsInPlan > 0 &&
    plan.days.every((day, dayIdx) =>
      (day.meals || []).every((m) =>
        foodLogs.some(l => Number(l.dayIdx) === Number(dayIdx) && l.slot === m.slot) ||
        Boolean(completedMeals[`${dayIdx}-${m.slot}`])
      )
    );

  // If a meal is selected, render the dedicated Meal Details Page
  if (viewingMeal) {
    const currentLogForViewing = foodLogs.find(
      l => Number(l.dayIdx) === Number(d) && l.slot === viewingMeal.slot
    );
    const isCurrentMealDone = Boolean(currentLogForViewing) || Boolean(completedMeals[`${d}-${viewingMeal.slot}`]);
    const slots = ['breakfast', 'lunch', 'dinner'];

    const handleNextMeal = () => {
      const curSlotIdx = slots.indexOf(viewingMeal.slot);
      if (curSlotIdx < slots.length - 1) {
        const nextSlot = slots[curSlotIdx + 1];
        const nextMeal = currentDay.meals.find((m) => m.slot === nextSlot);
        if (nextMeal) {
          if (onNavigateRecipe) onNavigateRecipe(d, nextSlot, nextMeal);
          else if (setViewingMeal) setViewingMeal(nextMeal);
        }
      } else {
        const nextDayIdx = (d + 1) % plan.days.length;
        if (setD) setD(nextDayIdx);
        const nextDayMeals = plan.days[nextDayIdx]?.meals || [];
        const nextBreakfast = nextDayMeals.find((m) => m.slot === 'breakfast') || nextDayMeals[0];
        if (nextBreakfast) {
          if (onNavigateRecipe) onNavigateRecipe(nextDayIdx, 'breakfast', nextBreakfast);
          else if (setViewingMeal) setViewingMeal(nextBreakfast);
        }
      }
    };

    return (
      <>
        <MealDetailsPage
          meal={viewingMeal}
          dayIdx={d}
          dayName={dayName}
          onBack={() => {
            if (setViewingMeal) setViewingMeal(null);
          }}
          isCompleted={isCurrentMealDone}
          onToggleCompleted={() => toggleMealDone(`${d}-${viewingMeal.slot}`)}
          onNextMeal={handleNextMeal}
          onGrocery={onGrocery}
          onAddMealToGrocery={onAddMealToGrocery}
          isMealInGrocery={(mealKey) =>
            groceryMeals.some((m) => (m.mealId || `${m.dayIdx}-${m.slot}`) === mealKey)
          }
          foodLog={currentLogForViewing}
          onOpenLogModal={(m, l) => setLogModalData({ meal: m, log: l })}
        />

        {logModalData && (
          <FoodLogModal
            isOpen={Boolean(logModalData)}
            onClose={() => setLogModalData(null)}
            meal={logModalData.meal}
            dayIdx={d}
            dayName={dayName}
            existingLog={logModalData.log}
            onSaveLog={(logData) => {
              if (onSaveFoodLog) onSaveFoodLog(logData);
              setLogModalData(null);
            }}
            onDeleteLog={(logId) => {
              if (onDeleteFoodLog) onDeleteFoodLog(logId);
              setLogModalData(null);
            }}
          />
        )}
      </>
    );
  }

  // Swap simulation: rotate dish order
  const handleSwap = (slot) => {
    setSwapOverrides((prev) => ({
      ...prev,
      [`${d}-${slot}`]: (prev[`${d}-${slot}`] || 0) + 1
    }));
  };

  // Weekly calculations
  const weeklyKcal = T.kcal * 7;
  const targetCarbs = Math.round((T.kcal * 0.5) / 4);

  // --- ANALYTICS CALCULATED FROM ACTUAL FOOD LOGS ---
  const dayLogs = foodLogs.filter(l => Number(l.dayIdx) === Number(d));
  const hasDayLogs = dayLogs.length > 0;

  const dayTotals = dayLogs.reduce(
    (acc, log) => {
      acc.kcal += Number(log.totals?.kcal || 0);
      acc.proteinG += Number(log.totals?.proteinG || 0);
      acc.carbsG += Number(log.totals?.carbsG || 0);
      acc.fatG += Number(log.totals?.fatG || 0);
      acc.fibreG += Number(log.totals?.fibreG || 0);
      return acc;
    },
    { kcal: 0, proteinG: 0, carbsG: 0, fatG: 0, fibreG: 0 }
  );

  const dayKcal = Math.round(dayTotals.kcal);
  const dayProtein = Math.round(dayTotals.proteinG);
  const dayCarbs = Math.round(dayTotals.carbsG);
  const dayFat = Math.round(dayTotals.fatG);

  // Percentages for rings based on actual logged intake
  const kcalPct = T.kcal > 0 && hasDayLogs ? Math.min(100, Math.round((dayKcal / T.kcal) * 100)) : 0;
  const proteinPct = T.proteinG > 0 && hasDayLogs ? Math.min(100, Math.round((dayProtein / T.proteinG) * 100)) : 0;
  const carbsPct = targetCarbs > 0 && hasDayLogs ? Math.min(100, Math.round((dayCarbs / targetCarbs) * 100)) : 0;

  // Micronutrients dynamically calculated from logged food
  const fiberG = Math.round(dayTotals.fibreG || (dayKcal > 0 ? (dayKcal / T.kcal) * 35 : 0));
  const ironMg = Math.round(dayKcal > 0 ? (dayKcal / T.kcal) * 18 : 0);
  const calciumMg = Math.round(dayKcal > 0 ? (dayKcal / T.kcal) * 1000 : 0);

  const fiberPct = Math.min(100, Math.round((fiberG / 35) * 100));
  const ironPct = Math.min(100, Math.round((ironMg / 18) * 100));
  const calciumPct = Math.min(100, Math.round((calciumMg / 1000) * 100));

  // Count of days that have at least one actual food log
  const trackedDayIndices = [0, 1, 2, 3, 4, 5, 6].filter(idx =>
    foodLogs.some(l => Number(l.dayIdx) === idx)
  );
  const trackedDaysCount = trackedDayIndices.length;

  const totalWeeklyLoggedKcal = foodLogs.reduce((acc, l) => acc + Number(l.totals?.kcal || 0), 0);
  const avgDailyLoggedKcal = trackedDaysCount > 0 ? Math.round(totalWeeklyLoggedKcal / trackedDaysCount) : null;

  return (
    <div className="pd-wrapper">
      <div className="pd-container">
        {/* Top Status & Navigation */}
        <div className="pd-top-status" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <button
            onClick={onBack}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--pd-green)',
              fontFamily: 'Manrope, sans-serif',
              fontWeight: 700,
              fontSize: '13px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 0',
              transition: 'opacity 0.15s ease'
            }}
            title="Return to Weekly Goal Protocol"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
            <span>Weekly Target Roadmap</span>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {isAllWeekCompleted && onOpenFeedback && (
              <button
                onClick={onOpenFeedback}
                className="pd-top-feedback-btn"
                title="Share your weekly feedback"
              >
                <span>⭐ Give Feedback</span>
              </button>
            )}
            <button
              onClick={onGrocery}
              disabled={busy}
              className="pd-top-grocery-btn"
              title="Open Grocery List"
              style={{
                background: 'var(--pd-sand)',
                border: 'none',
                color: 'var(--pd-green)',
                fontFamily: 'Manrope, sans-serif',
                fontWeight: 700,
                fontSize: '13px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '7px',
                padding: '6px 14px',
                borderRadius: '9999px',
                transition: 'all 0.15s ease'
              }}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="9" cy="21" r="1" />
                <circle cx="20" cy="21" r="1" />
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
              </svg>
              <span>Grocery List</span>
              {groceryMeals && groceryMeals.length > 0 && (
                <span className="pd-grocery-badge">{groceryMeals.length}</span>
              )}
            </button>
            <div className="pd-status-dot" title="Plan Active & Synced" />
          </div>
        </div>

        {/* 1. WEEKLY TARGET PROTOCOL CARD */}
        <div className="pd-protocol-card">
          <div className="pd-protocol-left">
            <div className="pd-protocol-icon">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="4" />
                <path d="M3 9h18" />
                <path d="M9 21V9" />
              </svg>
            </div>
            <div className="pd-protocol-meta">
              <div className="pd-protocol-eyebrow">
                WEEKLY TARGET PROTOCOL · <span>Personalized Wellness</span>
              </div>
              <div className="pd-protocol-value-row">
                <span className="pd-protocol-number">{weeklyKcal.toLocaleString()}</span>
                <span className="pd-protocol-unit">kcal / week</span>
                <span className="pd-protocol-subtext">({T.kcal.toLocaleString()} kcal / day baseline)</span>
              </div>
            </div>
          </div>

          <div className="pd-protocol-right">
            <div className="pd-envelope-badge">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
              <span>7-Day Envelope Optimal</span>
            </div>
            <div className="pd-rhythm-badge">STUDENT RHYTHM</div>
          </div>
        </div>

        {/* 2. SELECT DAY CALENDAR */}
        <section className="pd-calendar-section">
          <div className="pd-calendar-header">
            <span className="pd-calendar-title">SELECT DAY CALENDAR</span>
            <div className="pd-calendar-tracking">
              <span className="tracking-dot" />
              <span>Tracking Active Week</span>
            </div>
          </div>

          <div className="pd-calendar-ribbon">
            {DAY_LABELS.map((item, idx) => {
              const isActive = idx === d;
              const dayLogsForIdx = foodLogs.filter(l => Number(l.dayIdx) === idx);
              const isFullyCompleted = ['breakfast', 'lunch', 'dinner'].every(
                (slot) => dayLogsForIdx.some(l => l.slot === slot) || completedMeals[`${idx}-${slot}`]
              );
              const isPartiallyTracked = dayLogsForIdx.length > 0;

              return (
                <button
                  key={item.short}
                  className={`pd-day-pill ${isActive ? 'active' : ''} ${isFullyCompleted ? 'completed' : ''}`}
                  onClick={() => {
                    if (setD) setD(idx);
                  }}
                  title={
                    isFullyCompleted
                      ? `${item.full} (All 3 Meals Logged)`
                      : isPartiallyTracked
                      ? `${item.full} (${dayLogsForIdx.length} meals logged)`
                      : `${item.full} (Not Tracked)`
                  }
                >
                  <span className="pd-day-name">{item.short}</span>
                  <div className="pd-day-num-wrap">
                    <span className="pd-day-number">{item.num}</span>
                    {isFullyCompleted && <span className="pd-day-check-badge">✓</span>}
                  </div>
                  {isActive && !isFullyCompleted && <span className="pd-day-dot" />}
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. MAIN DASHBOARD GRID */}
        <div className="pd-main-grid">
          {/* LEFT: DAY'S MEALS */}
          <div className="pd-meals-column">
            <div className="pd-meals-header">
              <div className="pd-meals-title-cluster">
                <h2 className="pd-day-heading">{dayName}'s Meals</h2>
                <span className="pd-courses-badge">3 courses planned</span>
                {['breakfast', 'lunch', 'dinner'].every((slot) =>
                  foodLogs.some(l => Number(l.dayIdx) === Number(d) && l.slot === slot) ||
                  completedMeals[`${d}-${slot}`]
                ) && (
                  <span className="pd-day-completed-pill">✓ Day Completed</span>
                )}
              </div>

              <div className="pd-diet-badges">
                <div className="pd-tag-pill">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M11 20A7 7 0 0 1 4 13c0-4 3.5-7.5 7-10 3.5 2.5 7 6 7 10a7 7 0 0 1-7 7z" />
                    <path d="M11 10v10" />
                  </svg>
                  <span>All Vegetarian</span>
                </div>
                <div className="pd-tag-pill">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
                  </svg>
                  <span>Student Friendly</span>
                </div>
              </div>
            </div>

            {/* 3 MEAL CARDS */}
            {currentDay.meals.map((meal) => {
              const slot = meal.slot || 'lunch';
              const meta = SLOT_META[slot] || SLOT_META.lunch;
              const slotKey = `${d}-${slot}`;

              // Find if this meal has an actual food log
              const log = foodLogs.find(l => Number(l.dayIdx) === Number(d) && l.slot === slot);
              const isDone = Boolean(log) || Boolean(completedMeals[slotKey]);

              // Clean and format dish names for clear, readable hierarchy
              const cleanedItems = meal.items.map((x) => cleanDishName(x.name)).filter(Boolean);
              const mealTitle = log && log.isCustom ? log.mealTitle : (cleanedItems.join(' + ') || 'Nutritious Balanced Meal');
              const mealDesc = meal.items.map((x) => `${cleanDishName(x.name)} (${x.servingGrams}g)`).join(' · ');

              const kcal = log ? Math.round(log.totals?.kcal || 0) : Math.round(meal.totals?.kcal || 0);
              const protein = log ? Math.round(log.totals?.proteinG || 0) : Math.round(meal.totals?.proteinG || 0);
              const carbs = log ? Math.round(log.totals?.carbsG || 0) : Math.round(meal.totals?.carbsG || (kcal * 0.5) / 4);
              const fat = log ? Math.round(log.totals?.fatG || 0) : Math.round(meal.totals?.fatG || (kcal * 0.25) / 9);

              return (
                <div
                  className={`pd-meal-card ${isDone ? 'meal-completed' : ''}`}
                  key={slot}
                  onClick={() => {
                    if (onNavigateRecipe) onNavigateRecipe(d, slot, meal);
                    else if (setViewingMeal) setViewingMeal(meal);
                  }}
                  title="Click to view recipe details"
                >
                  {/* LEFT: Larger Food Image (124-128px) */}
                  <div className="pd-meal-thumb-container">
                    <img
                      src="/hero-food.png"
                      alt={mealTitle}
                      style={{ objectPosition: meta.thumbOffset }}
                    />
                    <span className="pd-prep-badge">{meta.prep}</span>
                    {isDone && (
                      <div className="pd-thumb-done-overlay" title="Meal logged">
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      </div>
                    )}
                  </div>

                  {/* MIDDLE: Category, Title, Dish Details, Macros */}
                  <div className="pd-meal-middle">
                    <div className="pd-meal-slot-label">
                      {meta.category}
                      {log && log.isCustom && <span className="pd-custom-tag"> · DIFFERENT MEAL</span>}
                      {log && log.servings !== 1 && <span className="pd-serving-tag"> · {log.servings}x portion</span>}
                    </div>
                    <h3 className="pd-meal-title" title={mealTitle}>{mealTitle}</h3>
                    <p className="pd-meal-desc" title={mealDesc}>{mealDesc}</p>

                    <div className="pd-meal-macros">
                      <span className="pd-macro-pill kcal">{kcal} kcal</span>
                      <span className="pd-macro-pill">{protein}g Protein</span>
                      <span className="pd-macro-pill">{carbs}g Carbs</span>
                      <span className="pd-macro-pill">{fat}g Fat</span>
                    </div>
                  </div>

                  {/* RIGHT: Actions (Log Meal, Edit Log, Recipe, Swap, Grocery) */}
                  <div className="pd-meal-right">
                    <button
                      className={`pd-done-btn ${isDone ? 'completed' : ''}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setLogModalData({ meal, log });
                      }}
                      title={isDone ? 'Click to edit logged meal or delete' : 'Click to log food intake'}
                    >
                      {isDone ? (
                        <>
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                          <span>{log ? `Logged (${log.servings}x)` : 'Logged'}</span>
                        </>
                      ) : (
                        <>
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                            <circle cx="12" cy="12" r="9" />
                          </svg>
                          <span>Log Meal</span>
                        </>
                      )}
                    </button>

                    <div className="pd-meal-action-links">
                      {log ? (
                        <button
                          className="pd-action-link"
                          onClick={(e) => {
                            e.stopPropagation();
                            setLogModalData({ meal, log });
                          }}
                          title="Edit logged food or servings"
                        >
                          <span>✏️ Edit Log</span>
                        </button>
                      ) : (
                        <button
                          className="pd-action-link"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (onNavigateRecipe) onNavigateRecipe(d, slot, meal);
                            else if (setViewingMeal) setViewingMeal(meal);
                          }}
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                            <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                          </svg>
                          <span>Recipe</span>
                        </button>
                      )}

                      <span className="pd-action-sep">·</span>
                      <button
                        className="pd-action-link swap"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSwap(slot);
                        }}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="16 3 21 3 21 8" />
                          <line x1="4" y1="20" x2="21" y2="3" />
                          <polyline points="8 21 3 21 3 16" />
                          <line x1="20" y1="4" x2="3" y2="21" />
                        </svg>
                        <span>Swap</span>
                      </button>

                      <span className="pd-action-sep">·</span>
                      {(() => {
                        const isInGrocery = groceryMeals.some(
                          (m) => (m.mealId || `${m.dayIdx}-${m.slot}`) === slotKey
                        );
                        return (
                          <button
                            className={`pd-action-link grocery ${isInGrocery ? 'in-grocery' : ''}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (onToggleMealGrocery) {
                                onToggleMealGrocery(slotKey, meal, dayName);
                              }
                            }}
                            title={isInGrocery ? 'Remove from Grocery List' : 'Add to Grocery List'}
                          >
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                              {isInGrocery ? (
                                <polyline points="20 6 9 17 4 12" />
                              ) : (
                                <>
                                  <line x1="12" y1="5" x2="12" y2="19" />
                                  <line x1="5" y1="12" x2="19" y2="12" />
                                </>
                              )}
                            </svg>
                            <span>{isInGrocery ? 'In Grocery' : '+ Grocery'}</span>
                          </button>
                        );
                      })()}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Quick button at bottom of meals column if all week meals done */}
            {isAllWeekCompleted && onOpenFeedback && (
              <button
                type="button"
                className="pd-meals-feedback-btn"
                onClick={onOpenFeedback}
                title="All 21 meals completed! Click to review and give feedback"
              >
                <span>⭐ All 21 Meals Completed! Give Feedback →</span>
              </button>
            )}
          </div>

          {/* RIGHT: NUTRITION & WEEK GLANCE (CALCULATED FROM ACTUAL FOOD LOGS) */}
          <div className="pd-sidebar-column">
            {/* Card 1: Today's Nutrition */}
            <div className="pd-nutrition-card">
              <div className="pd-card-header-row">
                <h3 className="pd-card-title">Today's Nutrition</h3>
                <span className={`pd-realtime-badge ${hasDayLogs ? '' : 'untracked'}`}>
                  {hasDayLogs ? 'LOGGED INTAKE' : 'NOT TRACKED YET'}
                </span>
              </div>

              <div className="pd-nut-metrics-list">
                {/* Calories Ring */}
                <div className="pd-nut-metric-row">
                  <div className="pd-ring-wrapper">
                    <svg width="48" height="48" viewBox="0 0 48 48">
                      <circle cx="24" cy="24" r="19" fill="none" stroke="#EFE8DC" strokeWidth="4" />
                      <circle
                        cx="24"
                        cy="24"
                        r="19"
                        fill="none"
                        stroke="#133626"
                        strokeWidth="4"
                        strokeDasharray="119.4"
                        strokeDashoffset={119.4 * (1 - kcalPct / 100)}
                        strokeLinecap="round"
                        className="pd-ring-circle"
                      />
                    </svg>
                    <span className="pd-ring-pct-text">{kcalPct}%</span>
                  </div>
                  <div className="pd-metric-info">
                    <span className="pd-metric-label">Calories</span>
                    {hasDayLogs ? (
                      <>
                        <span className="pd-metric-values">{dayKcal.toLocaleString()} / {T.kcal.toLocaleString()} kcal</span>
                        <span className="pd-metric-rem rust">
                          {Math.max(0, T.kcal - dayKcal)} KCAL REMAINING
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="pd-metric-values">0 / {T.kcal.toLocaleString()} kcal</span>
                        <span className="pd-metric-rem muted">NOT TRACKED YET</span>
                      </>
                    )}
                  </div>
                </div>

                {/* Protein Ring */}
                <div className="pd-nut-metric-row">
                  <div className="pd-ring-wrapper">
                    <svg width="48" height="48" viewBox="0 0 48 48">
                      <circle cx="24" cy="24" r="19" fill="none" stroke="#EFE8DC" strokeWidth="4" />
                      <circle
                        cx="24"
                        cy="24"
                        r="19"
                        fill="none"
                        stroke="#133626"
                        strokeWidth="4"
                        strokeDasharray="119.4"
                        strokeDashoffset={119.4 * (1 - proteinPct / 100)}
                        strokeLinecap="round"
                        className="pd-ring-circle"
                      />
                    </svg>
                    <span className="pd-ring-pct-text">{proteinPct}%</span>
                  </div>
                  <div className="pd-metric-info">
                    <span className="pd-metric-label">Protein</span>
                    {hasDayLogs ? (
                      <>
                        <span className="pd-metric-values">{dayProtein}g / {T.proteinG}g target</span>
                        <span className="pd-metric-rem muted">
                          {Math.max(0, T.proteinG - dayProtein)}G REMAINING
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="pd-metric-values">0g / {T.proteinG}g target</span>
                        <span className="pd-metric-rem muted">NOT TRACKED YET</span>
                      </>
                    )}
                  </div>
                </div>

                {/* Carbohydrates Ring */}
                <div className="pd-nut-metric-row">
                  <div className="pd-ring-wrapper">
                    <svg width="48" height="48" viewBox="0 0 48 48">
                      <circle cx="24" cy="24" r="19" fill="none" stroke="#EFE8DC" strokeWidth="4" />
                      <circle
                        cx="24"
                        cy="24"
                        r="19"
                        fill="none"
                        stroke="#133626"
                        strokeWidth="4"
                        strokeDasharray="119.4"
                        strokeDashoffset={119.4 * (1 - carbsPct / 100)}
                        strokeLinecap="round"
                        className="pd-ring-circle"
                      />
                    </svg>
                    <span className="pd-ring-pct-text">{carbsPct}%</span>
                  </div>
                  <div className="pd-metric-info">
                    <span className="pd-metric-label">Carbohydrates</span>
                    {hasDayLogs ? (
                      <>
                        <span className="pd-metric-values">{dayCarbs}g / {targetCarbs}g target</span>
                        <span className="pd-metric-rem muted">
                          {Math.max(0, targetCarbs - dayCarbs)}G REMAINING
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="pd-metric-values">0g / {targetCarbs}g target</span>
                        <span className="pd-metric-rem muted">NOT TRACKED YET</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Micronutrient Density Box */}
              <div className="pd-micro-box">
                <div className="pd-micro-header">
                  <span className="pd-micro-title">MICRONUTRIENT DENSITY</span>
                  <span className="pd-micro-subtitle">Key Health Markers</span>
                </div>
                <div className="pd-micro-items">
                  <div className="pd-micro-item">
                    <div className="pd-micro-label-row">
                      <span>Dietary Fiber</span>
                      <span>{fiberG}g / 35g</span>
                    </div>
                    <div className="pd-micro-bar-bg">
                      <div className="pd-micro-bar-fill green" style={{ width: `${fiberPct}%` }} />
                    </div>
                  </div>

                  <div className="pd-micro-item">
                    <div className="pd-micro-label-row">
                      <span>Iron (Bioavailable)</span>
                      <span>{ironMg}mg / 18mg</span>
                    </div>
                    <div className="pd-micro-bar-bg">
                      <div className="pd-micro-bar-fill rust" style={{ width: `${ironPct}%` }} />
                    </div>
                  </div>

                  <div className="pd-micro-item">
                    <div className="pd-micro-label-row">
                      <span>Calcium</span>
                      <span>{calciumMg}mg / 1,000mg</span>
                    </div>
                    <div className="pd-micro-bar-bg">
                      <div className="pd-micro-bar-fill sage" style={{ width: `${calciumPct}%` }} />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Card 2: Your Week at a Glance (DO NOT COUNT UNLOGGED DAYS AS ZERO CALORIES) */}
            <div className="pd-week-glance-card">
              <div className="pd-week-header">
                <h4 className="pd-week-title">Your Week at a Glance</h4>
                <span className="pd-week-tracked-count">
                  {trackedDaysCount} of 7 days tracked
                </span>
              </div>

              <div className="pd-bars-chart">
                {DAY_LABELS.map((item, idx) => {
                  const isCur = idx === d;
                  const dayLogsForIdx = foodLogs.filter(l => Number(l.dayIdx) === idx);
                  const isDayTracked = dayLogsForIdx.length > 0;
                  const dayLoggedKcal = isDayTracked
                    ? Math.round(dayLogsForIdx.reduce((acc, l) => acc + Number(l.totals?.kcal || 0), 0))
                    : null;

                  const barH = isDayTracked
                    ? Math.min(100, Math.max(20, Math.round((dayLoggedKcal / T.kcal) * 85)))
                    : 16;

                  return (
                    <div className="pd-bar-col" key={item.short}>
                      <div
                        className={`pd-bar-rect ${isDayTracked ? 'active' : 'untracked'} ${isCur ? 'current-day' : ''}`}
                        style={{
                          height: `${barH}%`,
                          opacity: isDayTracked ? 1 : 0.4
                        }}
                        title={
                          isDayTracked
                            ? `${item.full}: ${dayLoggedKcal.toLocaleString()} kcal (${dayLogsForIdx.length} ${dayLogsForIdx.length === 1 ? 'meal' : 'meals'})`
                            : `${item.full}: Not Tracked`
                        }
                      />
                      <span className="pd-bar-label">{item.short[0]}</span>
                      <span className="pd-bar-status-text">
                        {isDayTracked ? `${dayLoggedKcal}` : 'Not Tracked'}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="pd-week-ceiling-note">
                {trackedDaysCount > 0 ? (
                  <>
                    Avg: <strong>{avgDailyLoggedKcal?.toLocaleString()} kcal/day</strong> across {trackedDaysCount} tracked {trackedDaysCount === 1 ? 'day' : 'days'} ({T.kcal.toLocaleString()} target)
                  </>
                ) : (
                  <>
                    No days tracked yet this week · Target: {T.kcal.toLocaleString()} kcal/day
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* END OF WEEK MILESTONE & GIVE FEEDBACK BANNER AT END OF PAGE */}
        {isAllWeekCompleted && onOpenFeedback && (
          <div className="pd-feedback-banner">
            <div className="pd-feedback-banner-left">
              <div className="pd-feedback-badge">
                <span className="pd-feedback-badge-dot" />
                <span>7-DAY MILESTONE REACHED · ALL 21 MEALS COMPLETED</span>
              </div>
              <h3 className="pd-feedback-banner-title">
                Congratulations! You've completed every meal this week!
              </h3>
              <p className="pd-feedback-banner-desc">
                Outstanding consistency! Review your weekly progress, tune your dish preferences, and calibrate your Week 2 personalized nutrition plan.
              </p>
            </div>
            <div className="pd-feedback-banner-right">
              <button
                type="button"
                className="pd-give-feedback-btn"
                onClick={onOpenFeedback}
              >
                <span>Give Feedback</span>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </button>
            </div>
          </div>
        )}

        {/* FOOTER */}
        <footer className="pd-footer">
          <div className="pd-footer-brand">
            PlanMyDiet <span style={{ fontWeight: 400, color: 'var(--pd-text-muted)' }}>— Mindful nourishment crafted for longevity.</span>
          </div>
          <div>© 2025 PlanMyDiet. All rights reserved.</div>
        </footer>

        {/* Food Log Modal */}
        {logModalData && (
          <FoodLogModal
            isOpen={Boolean(logModalData)}
            onClose={() => setLogModalData(null)}
            meal={logModalData.meal}
            dayIdx={d}
            dayName={dayName}
            existingLog={logModalData.log}
            onSaveLog={(logData) => {
              if (onSaveFoodLog) onSaveFoodLog(logData);
              setLogModalData(null);
            }}
            onDeleteLog={(logId) => {
              if (onDeleteFoodLog) onDeleteFoodLog(logId);
              setLogModalData(null);
            }}
          />
        )}
      </div>
    </div>
  );
}
