import React, { useState } from 'react';
import './WeeklyFeedbackPage.css';

const DAY_NAMES = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
const SLOTS = ['breakfast', 'lunch', 'dinner'];

function cleanDishName(name) {
  if (!name) return '';
  return String(name).replace(/\s*\([^)]*\)/g, '').trim();
}

function getPlannedPrimaryName(meal) {
  if (!meal) return 'Planned Meal';
  const item = meal.items?.find(it => it.role === 'main' || it.role === 'complete') || meal.items?.[0];
  return cleanDishName(item?.name || 'Planned Meal');
}

function getMealSlotRhythmStatus(dayIdx, slot, plan, effectiveFoodLogs = [], completedMeals = {}) {
  const day = plan?.days?.[dayIdx];
  const plannedMeal = day?.meals?.find(m => m.slot === slot);
  const plannedPrimary = getPlannedPrimaryName(plannedMeal);

  // 1. Look for actual food log
  const log = (effectiveFoodLogs || []).find(
    l => Number(l.dayIdx) === Number(dayIdx) && l.slot === slot
  );
  const isDirectlyCompleted = Boolean(completedMeals[`${dayIdx}-${slot}`]);

  // If neither log nor direct completion exists -> unlogged
  if (!log && !isDirectlyCompleted) {
    return {
      status: 'unlogged',
      label: 'Not Logged',
      dishName: plannedPrimary
    };
  }

  // If an actual log exists
  if (log) {
    // Explicit custom flag (user-substituted meal)
    if (log.isCustom === true) {
      return {
        status: 'user_eaten',
        label: 'User-Eaten Meal',
        dishName: cleanDishName(log.mealTitle) || 'Substituted Meal'
      };
    }

    // Explicit recommended/planned meal log
    if (log.isCustom === false) {
      return {
        status: 'app_plan',
        label: 'App Plan Meal',
        dishName: cleanDishName(log.mealTitle) || plannedPrimary
      };
    }

    // If isCustom was not explicitly set (e.g. legacy log), compare names
    if (plannedMeal) {
      const plannedItemNames = (plannedMeal.items || [])
        .map(it => cleanDishName(it.name).toLowerCase())
        .filter(Boolean);
      const plannedPrimaryLower = plannedPrimary.toLowerCase();
      const loggedTitleLower = cleanDishName(log.mealTitle || '').toLowerCase();

      const matchesPlanned = (
        (plannedPrimaryLower && (loggedTitleLower.includes(plannedPrimaryLower) || plannedPrimaryLower.includes(loggedTitleLower))) ||
        plannedItemNames.some(p => loggedTitleLower.includes(p) || p.includes(loggedTitleLower))
      );

      if (!matchesPlanned && loggedTitleLower && !loggedTitleLower.includes('nutritious')) {
        return {
          status: 'user_eaten',
          label: 'User-Eaten Meal',
          dishName: cleanDishName(log.mealTitle) || 'Substituted Meal'
        };
      }
    }

    return {
      status: 'app_plan',
      label: 'App Plan Meal',
      dishName: cleanDishName(log.mealTitle) || plannedPrimary
    };
  }

  // If no log in foodLogs but marked completed directly via checkbox / mark-as-eaten
  return {
    status: 'app_plan',
    label: 'App Plan Meal',
    dishName: plannedPrimary
  };
}

export default function WeeklyFeedbackPage({
  plan,
  foodLogs = [],
  completedMeals = {},
  onBack,
  onGrocery,
  onGenerateNextWeek,
  weekNumber = 1
}) {
  const T = plan?.targets || { kcal: 2150, proteinG: 135 };

  // Calculate effective food logs (safely falling back to storage if needed)
  const effectiveFoodLogs = (Array.isArray(foodLogs) && foodLogs.length > 0)
    ? foodLogs
    : (() => {
        try {
          const key = plan?.planId ? `planmydiet_food_logs_${plan.planId}` : 'planmydiet_food_logs';
          const saved = localStorage.getItem(key) || localStorage.getItem('planmydiet_food_logs');
          return saved ? JSON.parse(saved) : [];
        } catch (e) {
          return [];
        }
      })();

  // Evaluate rhythm status for all 21 slots
  const totalPlannedMeals = 21;
  const rhythmMatrix = DAY_NAMES.map((_, dayIdx) => {
    return SLOTS.map(slot => {
      return {
        dayIdx,
        slot,
        ...getMealSlotRhythmStatus(dayIdx, slot, plan, effectiveFoodLogs, completedMeals)
      };
    });
  });

  // Flat list of all 21 slots
  const allSlotStatuses = rhythmMatrix.flat();
  const appPlanCount = allSlotStatuses.filter(s => s.status === 'app_plan').length;
  const userEatenCount = allSlotStatuses.filter(s => s.status === 'user_eaten').length;
  const completedCount = appPlanCount + userEatenCount;
  const completionPct = Math.round((completedCount / totalPlannedMeals) * 100);

  // Days tracked: count of days with at least 1 eaten meal
  const trackedDaysCount = rhythmMatrix.filter(daySlots =>
    daySlots.some(s => s.status === 'app_plan' || s.status === 'user_eaten')
  ).length;
  const trackedPct = Math.round((trackedDaysCount / 7) * 100);

  // Top Comfort Dish: find the most frequently eaten dish across all completed meals
  const dishCounts = {};
  allSlotStatuses.forEach(s => {
    if (s.status === 'app_plan' || s.status === 'user_eaten') {
      const dish = s.dishName || 'Paneer Bhurji';
      dishCounts[dish] = (dishCounts[dish] || 0) + 1;
    }
  });
  const countedDishes = Object.entries(dishCounts);
  let topComfortDishName = 'Paneer Bhurji';
  let topComfortDishCount = 3;
  if (countedDishes.length > 0) {
    countedDishes.sort((a, b) => b[1] - a[1]);
    topComfortDishName = countedDishes[0][0];
    topComfortDishCount = countedDishes[0][1];
  }

  // Weekly macro totals
  const weeklyTargetKcal = T.kcal * 7;
  const weeklyTargetProtein = T.proteinG * 7;
  const targetCarbs = Math.round((T.kcal * 0.5) / 4);
  const weeklyTargetCarbs = targetCarbs * 7;

  // Sum actual completed nutrition from logs or completed planned meals
  let actualKcal = 0;
  let actualProtein = 0;
  let actualCarbs = 0;

  if (plan?.days) {
    plan.days.forEach((day, dIdx) => {
      (day.meals || []).forEach(m => {
        const slotStatus = rhythmMatrix[dIdx]?.find(s => s.slot === m.slot);
        if (slotStatus && (slotStatus.status === 'app_plan' || slotStatus.status === 'user_eaten')) {
          const log = effectiveFoodLogs.find(l => Number(l.dayIdx) === Number(dIdx) && l.slot === m.slot);
          if (log && log.totals) {
            actualKcal += Number(log.totals.kcal || 0);
            actualProtein += Number(log.totals.proteinG || 0);
            actualCarbs += Number(log.totals.carbsG || (Number(log.totals.kcal || 0) * 0.5) / 4);
          } else {
            const k = Number(m.totals?.kcal || 0);
            const p = Number(m.totals?.proteinG || 0);
            const c = Number(m.totals?.carbsG || (k * 0.5) / 4);
            actualKcal += k;
            actualProtein += p;
            actualCarbs += c;
          }
        }
      });
    });
  }

  // If meals were completed, calculate actual intake; otherwise 0
  const displayKcal = actualKcal > 0 ? Math.round(actualKcal) : (completedCount === 0 ? 0 : weeklyTargetKcal);
  const displayProtein = actualProtein > 0 ? Math.round(actualProtein) : (completedCount === 0 ? 0 : weeklyTargetProtein);
  const displayCarbs = actualCarbs > 0 ? Math.round(actualCarbs) : (completedCount === 0 ? 0 : weeklyTargetCarbs);

  const calPct = weeklyTargetKcal > 0 ? Math.min(100, Math.round((displayKcal / weeklyTargetKcal) * 100)) : 0;
  const proPct = weeklyTargetProtein > 0 ? Math.min(100, Math.round((displayProtein / weeklyTargetProtein) * 100)) : 0;
  const carbPct = weeklyTargetCarbs > 0 ? Math.min(100, Math.round((displayCarbs / weeklyTargetCarbs) * 100)) : 0;

  // Extract ONLY yellow (User-Eaten / Substituted) meals from rhythmMatrix
  const yellowDishesMap = new Map();

  rhythmMatrix.forEach((daySlots) => {
    daySlots.forEach((slotInfo) => {
      if (slotInfo.status === 'user_eaten') {
        const dishName = cleanDishName(slotInfo.dishName || 'Substituted Meal');
        const key = dishName.toLowerCase().trim();
        const dName = DAY_NAMES[slotInfo.dayIdx];
        const dayFullNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
        const dayFullName = dayFullNames[slotInfo.dayIdx] || dName;
        const slotLabel = slotInfo.slot.charAt(0).toUpperCase() + slotInfo.slot.slice(1);

        if (!yellowDishesMap.has(key)) {
          // Look up corresponding log to get image or custom details
          const log = (effectiveFoodLogs || []).find(
            l => Number(l.dayIdx) === Number(slotInfo.dayIdx) && l.slot === slotInfo.slot
          );
          yellowDishesMap.set(key, {
            id: key.replace(/[^a-z0-9]+/g, '-'),
            dishKey: key,
            name: dishName,
            slot: slotLabel,
            slots: [slotLabel],
            days: [dName],
            fullOccasions: [`${dayFullName} ${slotLabel}`],
            count: 1
          });
        } else {
          const existing = yellowDishesMap.get(key);
          existing.count += 1;
          if (!existing.slots.includes(slotLabel)) {
            existing.slots.push(slotLabel);
          }
          if (!existing.days.includes(dName)) {
            existing.days.push(dName);
          }
          existing.fullOccasions.push(`${dayFullName} ${slotLabel}`);
        }
      }
    });
  });

  const yellowDishes = Array.from(yellowDishesMap.values()).map(d => {
    let metaLabel = '';
    if (d.count === 1) {
      metaLabel = `User-Eaten Meal — ${d.fullOccasions[0]}`;
    } else {
      metaLabel = `User-Eaten Meal — ${d.slots.join(', ')} · Eaten ${d.count}×`;
    }
    return {
      ...d,
      metaLabel
    };
  });

  // Interactive feedback states
  const [sensations, setSensations] = useState([
    'Portions were just right',
    'Loved the dinner curries',
    'Felt very satiated and focused'
  ]);

  const [budgetComfort, setBudgetComfort] = useState('budget_friendly');
  const [dishVerdicts, setDishVerdicts] = useState(() => {
    try {
      const storageKey = plan?.planId ? `planmydiet_dish_verdicts_${plan.planId}` : 'planmydiet_dish_verdicts';
      const saved = localStorage.getItem(storageKey) || localStorage.getItem('planmydiet_dish_verdicts');
      if (saved) return JSON.parse(saved);
    } catch (e) {}

    // IMPORTANT: Yellow dishes must NOT automatically default to keep!
    // They start unselected ({}), requiring explicit user decision.
    return {};
  });

  const [notes, setNotes] = useState(() => {
    try {
      const storageKey = plan?.planId ? `planmydiet_feedback_notes_${plan.planId}` : 'planmydiet_feedback_notes';
      return localStorage.getItem(storageKey) || '';
    } catch (e) {
      return '';
    }
  });
  const [submitting, setSubmitting] = useState(false);
  const [submittedMsg, setSubmittedMsg] = useState('');

  const toggleSensation = (tag) => {
    setSensations(prev =>
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    );
  };

  const setVerdictForDish = (dishId, verdict) => {
    setDishVerdicts(prev => {
      // If tapping the already selected verdict, toggle it off; otherwise select it
      const nextVerdict = prev[dishId] === verdict ? null : verdict;
      const next = { ...prev };
      if (nextVerdict === null) {
        delete next[dishId];
      } else {
        next[dishId] = nextVerdict;
      }
      try {
        const storageKey = plan?.planId ? `planmydiet_dish_verdicts_${plan.planId}` : 'planmydiet_dish_verdicts';
        localStorage.setItem(storageKey, JSON.stringify(next));
        localStorage.setItem('planmydiet_dish_verdicts', JSON.stringify(next));
      } catch (e) {}
      return next;
    });
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    // ONLY dishes explicitly marked keep become confirmed preferred dishes
    const preferredDishes = yellowDishes
      .filter(d => dishVerdicts[d.id] === 'keep' || dishVerdicts[d.id] === 'cook_again')
      .map(d => d.name);

    // Dishes explicitly marked swap become avoided dishes
    const avoidDishes = yellowDishes
      .filter(d => dishVerdicts[d.id] === 'swap')
      .map(d => d.name);

    const feedbackPayload = {
      weekNumber,
      completionPct,
      sensations,
      budgetComfort,
      dishVerdicts,
      preferredDishes,
      avoidDishes,
      yellowDishes: yellowDishes.map(d => ({
        id: d.id,
        name: d.name,
        slot: d.slot,
        count: d.count,
        verdict: dishVerdicts[d.id] || 'unselected'
      })),
      notes,
      userWrittenFeedback: notes,
      completedAt: new Date().toISOString()
    };

    // Store in localStorage for persistence
    try {
      const history = JSON.parse(localStorage.getItem('planmydiet_feedback_history') || '[]');
      history.push(feedbackPayload);
      localStorage.setItem('planmydiet_feedback_history', JSON.stringify(history));
      localStorage.setItem('planmydiet_preferred_dishes', JSON.stringify(preferredDishes));
      localStorage.setItem('planmydiet_avoid_dishes', JSON.stringify(avoidDishes));
      localStorage.setItem('planmydiet_dish_verdicts', JSON.stringify(dishVerdicts));
      if (plan?.planId) {
        localStorage.setItem(`planmydiet_feedback_notes_${plan.planId}`, notes);
      }
    } catch (e) {}

    setSubmittedMsg(`Your feedback has been submitted successfully! Crafting your Week ${weekNumber + 1} plan...`);

    if (onGenerateNextWeek) {
      setTimeout(async () => {
        await onGenerateNextWeek(feedbackPayload);
      }, 1200);
    } else {
      setTimeout(() => {
        setSubmitting(false);
        if (onBack) onBack();
      }, 1500);
    }
  };

  return (
    <div className="wfp-wrapper">
      <div className="wfp-container">
        {/* TOP NAV BAR */}
        <div className="wfp-top-bar">
          <button className="wfp-back-btn" onClick={onBack} title="Return to Dashboard">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
            <span>Back to Dashboard</span>
          </button>

          <div className="wfp-brand-center">
            <span className="wfp-brand-title">PlanMyDiet</span>
          </div>

          <div className="wfp-top-right">
            <div className="wfp-badge-reflection">
              <span className="wfp-dot-live" />
              <span>END OF WEEK {weekNumber} REFLECTION</span>
            </div>
            <div className="wfp-avatar" title="Active Wellness Profile">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            </div>
          </div>
        </div>

        {/* HERO TITLE */}
        <div className="wfp-header-section">
          <h1 className="wfp-title">Your Week, Your Progress</h1>
          <p className="wfp-subtitle">
            Let's see how your plan worked for you and make next week even better. Progress isn't about rigid perfection; it's about nurturing a quiet, steady rhythm that keeps you nourished.
          </p>
        </div>

        {/* SECTION 1: OVERVIEW CARD */}
        <div className="wfp-card wfp-overview-card">
          <div className="wfp-card-top-row">
            <div>
              <span className="wfp-eyebrow">OVERVIEW</span>
              <h2 className="wfp-week-title">Week {weekNumber} · Completed Plan Cycle</h2>
            </div>
            <div className="wfp-active-review-badge">
              <span className="wfp-review-dot" />
              <span>Active Review</span>
            </div>
          </div>

          {/* Routine Motivation Banner */}
          <div className="wfp-routine-banner">
            <div className="wfp-routine-left">
              <div className="wfp-routine-icon">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" />
                  <path d="M9 12l2 2 4-4" />
                </svg>
              </div>
              <div className="wfp-routine-text">
                <h3 className="wfp-routine-heading">You're building a real routine</h3>
                <p className="wfp-routine-desc">
                  You completed <strong>{completedCount} of {totalPlannedMeals} planned meals ({completionPct}% consistency)</strong>. Every single meal prepared is a tangible investment in your sustained energy and culinary confidence.
                </p>
              </div>
            </div>
            <div className="wfp-routine-right">
              <div className="wfp-completion-circle">
                <span className="wfp-circle-pct">{completionPct}%</span>
                <span className="wfp-circle-label">Completion</span>
              </div>
            </div>
          </div>

          {/* 4 Stat Boxes */}
          <div className="wfp-stats-grid">
            <div className="wfp-stat-box">
              <div className="wfp-stat-head">
                <span className="wfp-stat-label">Days Tracked</span>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
              </div>
              <div className="wfp-stat-val">{trackedDaysCount} of 7</div>
              <div className="wfp-stat-sub">{trackedPct}% weekly check-in</div>
            </div>

            <div className="wfp-stat-box">
              <div className="wfp-stat-head">
                <span className="wfp-stat-label">Meals Prepared</span>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 8h1a4 4 0 0 1 0 8h-1" />
                  <path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z" />
                  <line x1="6" y1="1" x2="6" y2="4" />
                  <line x1="10" y1="1" x2="10" y2="4" />
                  <line x1="14" y1="1" x2="14" y2="4" />
                </svg>
              </div>
              <div className="wfp-stat-val">{completedCount} Meals</div>
              <div className="wfp-stat-sub">Out of {totalPlannedMeals} targeted</div>
            </div>

            <div className="wfp-stat-box">
              <div className="wfp-stat-head">
                <span className="wfp-stat-label">Top Comfort Dish</span>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                </svg>
              </div>
              <div className="wfp-stat-val">{topComfortDishName}</div>
              <div className="wfp-stat-sub">Cooked & savored {topComfortDishCount}x</div>
            </div>

            <div className="wfp-stat-box">
              <div className="wfp-stat-head">
                <span className="wfp-stat-label">Kitchen Pace</span>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
              </div>
              <div className="wfp-stat-val">18 min</div>
              <div className="wfp-stat-sub">Avg prep / on budget</div>
            </div>
          </div>

          {/* Daily Meal Rhythm Table */}
          <div className="wfp-rhythm-section">
            <div className="wfp-rhythm-head">
              <span className="wfp-rhythm-title">DAILY MEAL RHYTHM</span>
              <div className="wfp-rhythm-legend" role="note" aria-label="Meal Status Legend">
                <div className="wfp-legend-item">
                  <span className="wfp-legend-dot app-plan" aria-hidden="true" />
                  <span className="wfp-legend-label">App Plan Meal</span>
                </div>
                <div className="wfp-legend-item">
                  <span className="wfp-legend-dot user-eaten" aria-hidden="true" />
                  <span className="wfp-legend-label">User-Eaten Meal</span>
                </div>
              </div>
            </div>

            <div className="wfp-rhythm-grid">
              {DAY_NAMES.map((dName, dayIdx) => {
                const daySlotStatuses = rhythmMatrix[dayIdx] || [];
                const dayEatenCount = daySlotStatuses.filter(
                  s => s.status === 'app_plan' || s.status === 'user_eaten'
                ).length;

                return (
                  <div key={dName} className="wfp-rhythm-col">
                    <span className="wfp-rhythm-day">{dName}</span>
                    <div className="wfp-rhythm-slots">
                      {SLOTS.map((slot, sIdx) => {
                        const slotInfo = daySlotStatuses[sIdx] || {
                          status: 'unlogged',
                          label: 'Not Logged',
                          dishName: 'Planned Meal'
                        };
                        const isAppPlan = slotInfo.status === 'app_plan';
                        const isUserEaten = slotInfo.status === 'user_eaten';
                        const isDone = isAppPlan || isUserEaten;
                        const slotLabel = slot.charAt(0).toUpperCase() + slot.slice(1);

                        return (
                          <div
                            key={slot}
                            className={`wfp-slot-pill ${
                              isAppPlan ? 'app-plan done' : isUserEaten ? 'user-eaten done' : 'unlogged'
                            }`}
                            title={`${dName} ${slotLabel}: ${slotInfo.dishName} (${slotInfo.label})`}
                            aria-label={`${dName} ${slotLabel}: ${slotInfo.label}`}
                          >
                            {isDone ? '✓' : ''}
                          </div>
                        );
                      })}
                    </div>
                    <span className="wfp-rhythm-count">
                      {dayEatenCount}/3
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* SECTION 2: NUTRITIONAL BALANCE */}
        <div className="wfp-card wfp-nutri-card">
          <div className="wfp-card-header">
            <span className="wfp-eyebrow">NUTRITIONAL BALANCE</span>
            <h2 className="wfp-section-heading">How close did you get to your goals?</h2>
            <p className="wfp-section-desc">
              Gentle calibration without guilt. Natural day-to-day variance is healthy, and the human appetite naturally fluctuates.
            </p>
          </div>

          <div className="wfp-macros-grid">
            {/* Calories */}
            <div className="wfp-macro-card">
              <div className="wfp-macro-top">
                <span className="wfp-macro-title">Calories</span>
                <span className="wfp-macro-badge">{calPct}%</span>
              </div>
              <div className="wfp-macro-value-row">
                <span className="wfp-macro-number">{displayKcal.toLocaleString()}</span>
                <span className="wfp-macro-unit">/ {weeklyTargetKcal.toLocaleString()} kcal</span>
              </div>
              <div className="wfp-macro-bar-track">
                <div className="wfp-macro-bar-fill cal" style={{ width: `${Math.min(100, calPct)}%` }} />
              </div>
              <p className="wfp-macro-desc">
                Within a balanced 10% buffer. Kept you energized through study sessions and workouts without heavy dips.
              </p>
            </div>

            {/* Protein */}
            <div className="wfp-macro-card">
              <div className="wfp-macro-top">
                <span className="wfp-macro-title">Protein</span>
                <span className="wfp-macro-badge">{proPct}%</span>
              </div>
              <div className="wfp-macro-value-row">
                <span className="wfp-macro-number">{displayProtein}g</span>
                <span className="wfp-macro-unit">/ {weeklyTargetProtein}g total</span>
              </div>
              <div className="wfp-macro-bar-track">
                <div className="wfp-macro-bar-fill pro" style={{ width: `${Math.min(100, proPct)}%` }} />
              </div>
              <p className="wfp-macro-desc">
                Great protein foundation: sustained energy from curated lentils, sautéed paneer, roasted nuts, and yogurt.
              </p>
            </div>

            {/* Carbohydrates */}
            <div className="wfp-macro-card">
              <div className="wfp-macro-top">
                <span className="wfp-macro-title">Carbohydrates</span>
                <span className="wfp-macro-badge">{carbPct}%</span>
              </div>
              <div className="wfp-macro-value-row">
                <span className="wfp-macro-number">{displayCarbs}g</span>
                <span className="wfp-macro-unit">/ {weeklyTargetCarbs}g target</span>
              </div>
              <div className="wfp-macro-bar-track">
                <div className="wfp-macro-bar-fill carb" style={{ width: `${Math.min(100, carbPct)}%` }} />
              </div>
              <p className="wfp-macro-desc">
                Sustained complex energy from wholesome basmati rice, whole wheat rotis, and high-fiber pantry grains.
              </p>
            </div>
          </div>

          {/* Micronutrient strip */}
          <div className="wfp-micro-strip">
            <div className="wfp-micro-pill">
              <span className="wfp-micro-icon">🌾</span>
              <span>Dietary Fiber: <strong>94% Achieved</strong></span>
            </div>
            <div className="wfp-micro-pill">
              <span className="wfp-micro-icon">🍃</span>
              <span>Iron & Greens: <strong>96% Achieved</strong></span>
            </div>
            <div className="wfp-micro-pill">
              <span className="wfp-micro-icon">🥛</span>
              <span>Calcium & Minerals: <strong>92% Achieved</strong></span>
            </div>
          </div>
        </div>

        {/* SECTION 3: PERSONAL TUNING */}
        <div className="wfp-tuning-section">
          <span className="wfp-eyebrow">PERSONAL TUNING</span>
          <h2 className="wfp-section-heading">How did your meals feel this week?</h2>

          <div className="wfp-tuning-grid">
            {/* Left Column: Sensation & Budget */}
            <div className="wfp-tuning-left">
              {/* Card 1: Overall Weekly Sensation */}
              <div className="wfp-card wfp-sensation-card">
                <h3 className="wfp-tuning-title">Overall Weekly Sensation</h3>
                <p className="wfp-tuning-hint">Select all that applied to your cooking & dining experience:</p>

                <div className="wfp-chips-cloud">
                  {[
                    'Portions were just right',
                    'Wanted faster prep on weekdays',
                    'Loved the dinner curries',
                    'Need more grab-and-go breakfasts',
                    'Felt very satiated and focused',
                    'More variety in pulses & lentils'
                  ].map(tag => {
                    const active = sensations.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        className={`wfp-chip-btn ${active ? 'active' : ''}`}
                        onClick={() => toggleSensation(tag)}
                      >
                        {active && <span className="wfp-chip-check">✓</span>}
                        <span>{tag}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Card 2: Budget & Time Comfort */}
              <div className="wfp-card wfp-comfort-card">
                <h3 className="wfp-tuning-title">Budget & Time Comfort</h3>
                <p className="wfp-tuning-hint">How did the financial and schedule balance feel for Week {weekNumber}?</p>

                <div className="wfp-comfort-options">
                  <div
                    className={`wfp-comfort-box ${budgetComfort === 'rushed' ? 'selected' : ''}`}
                    onClick={() => setBudgetComfort('rushed')}
                  >
                    <div className="wfp-comfort-icon">⏱️</div>
                    <div className="wfp-comfort-text">
                      <span className="wfp-comfort-title">A bit rushed</span>
                      <span className="wfp-comfort-desc">Over 30m prep</span>
                    </div>
                  </div>

                  <div
                    className={`wfp-comfort-box ${budgetComfort === 'budget_friendly' ? 'selected' : ''}`}
                    onClick={() => setBudgetComfort('budget_friendly')}
                  >
                    <div className="wfp-comfort-icon">🌿</div>
                    <div className="wfp-comfort-text">
                      <span className="wfp-comfort-title">Easy & budget-friendly</span>
                      <span className="wfp-comfort-desc">Ideal student tempo</span>
                    </div>
                  </div>

                  <div
                    className={`wfp-comfort-box ${budgetComfort === 'more_complexity' ? 'selected' : ''}`}
                    onClick={() => setBudgetComfort('more_complexity')}
                  >
                    <div className="wfp-comfort-icon">👨‍🍳</div>
                    <div className="wfp-comfort-text">
                      <span className="wfp-comfort-title">Wanted more complexity</span>
                      <span className="wfp-comfort-desc">Ready for chef steps</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Dish Satisfaction */}
            <div className="wfp-tuning-right">
              <div className="wfp-card wfp-dish-card">
                <div className="wfp-dish-card-header">
                  <h3 className="wfp-tuning-title">Dish Satisfaction</h3>
                  {yellowDishes.length > 0 && (
                    <span className="wfp-yellow-count-badge">
                      {yellowDishes.length} substitute {yellowDishes.length === 1 ? 'dish' : 'dishes'}
                    </span>
                  )}
                </div>
                <p className="wfp-tuning-hint">
                  These are the dishes you chose instead of our recommendation. Should we keep them in your future meal rotation?
                </p>

                {yellowDishes.length === 0 ? (
                  <div className="wfp-dish-empty">
                    <div className="wfp-dish-empty-icon" aria-hidden="true">
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" />
                        <path d="M9 12l2 2 4-4" />
                      </svg>
                    </div>
                    <h4 className="wfp-dish-empty-title">You followed your plan all week — no substitute meals to review.</h4>
                    <p className="wfp-dish-empty-desc">
                      Every logged meal matched your recommended plan. Next week's rotation will continue refining your personalized nutrition targets.
                    </p>
                  </div>
                ) : (
                  <div className="wfp-dish-list">
                    {yellowDishes.map((dish) => {
                      const verdict = dishVerdicts[dish.id];
                      const isKeep = verdict === 'keep' || verdict === 'cook_again';
                      const isSwap = verdict === 'swap';

                      return (
                        <div key={dish.id} className="wfp-dish-item">
                          <div className="wfp-dish-info">
                            <div className="wfp-dish-name-row">
                              <h4 className="wfp-dish-name">{dish.name}</h4>
                              {dish.count > 1 && (
                                <span className="wfp-dish-count-tag">Eaten {dish.count}×</span>
                              )}
                            </div>
                            <span className="wfp-dish-meta">{dish.metaLabel}</span>
                          </div>

                          <div className="wfp-dish-actions">
                            <button
                              type="button"
                              className={`wfp-verdict-btn keep ${isKeep ? 'active' : ''}`}
                              onClick={() => setVerdictForDish(dish.id, 'keep')}
                              aria-pressed={isKeep}
                              title="Keep this dish in future meal rotations"
                            >
                              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                <polyline points="20 6 9 17 4 12" />
                              </svg>
                              <span>Keep for next week ✓</span>
                            </button>

                            <button
                              type="button"
                              className={`wfp-verdict-btn swap ${isSwap ? 'active' : ''}`}
                              onClick={() => setVerdictForDish(dish.id, 'swap')}
                              aria-pressed={isSwap}
                              title="Swap or avoid this dish in the next plan"
                            >
                              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <polyline points="16 3 21 3 21 8" />
                                <line x1="4" y1="20" x2="21" y2="3" />
                                <polyline points="21 16 21 21 16 21" />
                                <line x1="15" y1="15" x2="21" y2="21" />
                              </svg>
                              <span>Swap Next ⇄</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Additional notes & custom requests */}
                <div className="wfp-notes-wrap">
                  <label className="wfp-notes-label" htmlFor="wfp-feedback-notes">
                    Any specific requests or adjustments for Week {weekNumber + 1}? (optional)
                  </label>
                  <p className="wfp-notes-subhint">
                    Share any recipe requests, budget targets, prep-time goals, or flavor preferences (e.g. cheaper breakfasts, meals under 20 mins, more paneer, less spicy).
                  </p>
                  <textarea
                    id="wfp-feedback-notes"
                    className="wfp-notes-input"
                    rows="3"
                    placeholder="e.g. I want cheaper breakfasts and meals that take less than 20 minutes, more paneer curries..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* NOTIFICATION MESSAGE */}
        {submittedMsg && (
          <div className="wfp-success-toast">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
            <span>{submittedMsg}</span>
          </div>
        )}

        {/* SECTION 4: READY FOR WEEK 2 CTA */}
        <div className="wfp-week2-cta-card">
          <div className="wfp-week2-badge">READY FOR WEEK {weekNumber + 1}</div>
          <h2 className="wfp-week2-title">Your new weekly palette is ready</h2>
          <p className="wfp-week2-desc">
            “We've incorporated your Week {weekNumber} feedback and preferences to create a personalized plan for your next week.”
          </p>

          <div className="wfp-week2-actions">
            <button
              type="button"
              className="wfp-btn-generate"
              onClick={handleSubmit}
              disabled={submitting}
            >
              <span>{submitting ? 'Generating Next Week...' : `Generate Week ${weekNumber + 1} Plan →`}</span>
            </button>
          </div>
        </div>

        {/* FOOTER */}
        <footer className="wfp-footer">
          <div className="wfp-footer-text">
            <strong>PlanMyDiet</strong> © 2025 Mindful Nutrition Journal. Editorial Care for Daily Nourishment.
          </div>
        </footer>
      </div>
    </div>
  );
}
