import React, { useState, useEffect, useRef, useCallback } from 'react';
import { apiUrl } from './apiConfig';
import LandingPage from './LandingPage';
import PlanDashboard from './PlanDashboard';
import QuestionnaireNav from './QuestionnaireNav';
import QuestionnaireStep from './QuestionnaireStep';
import BmiAnalysisPage from './BmiAnalysisPage';
import PlanReadyLoadingPage from './PlanReadyLoadingPage';
import WeeklyGoalPage from './WeeklyGoalPage';
import GroceryListPage from './GroceryListPage';
import WeeklyFeedbackPage from './WeeklyFeedbackPage';
import FunCornerPage from './FunCornerPage';
import './Questionnaire.css';

const STEPS = [
  {
    k: 'ageBracket',
    q: 'What is your age?',
    cat: 'YOUR PROFILE',
    desc: 'Based on your age, we calibrate your baseline metabolic pacing and energy target.',
    o: [['18-24', '18 – 24'], ['25-34', '25 – 34'], ['35-49', '35 – 49'], ['50+', '50+']]
  },
  {
    k: 'sex',
    q: 'What is your biological sex?',
    cat: 'BIOMETRIC BASELINE',
    desc: 'Biological sex helps calculate accurate resting metabolic rate (BMR) estimates.',
    o: [['female', 'Female'], ['male', 'Male'], ['other', 'Non-binary / prefer not to say']]
  },
  {
    k: 'heightCm',
    q: 'What is your height?',
    cat: 'BIOMETRICS',
    desc: 'Height anchors the Mifflin-St Jeor formula for accurate baseline energy estimation.'
  },
  {
    k: 'weightKg',
    q: 'What is your current weight?',
    cat: 'BIOMETRICS',
    desc: 'Used to determine daily protein distribution, satiety quotient, and safe progression.'
  },
  {
    k: 'bmi',
    q: 'Your Metabolic Baseline & BMI',
    cat: 'BIOMETRIC ANALYSIS',
    desc: 'Calculated from your height and weight to calibrate healthy caloric distribution.'
  },
  {
    k: 'sleep',
    q: 'How many hours do you usually sleep?',
    cat: 'LIFESTYLE',
    desc: 'Sleep depth governs cortisol, ghrelin, and natural nighttime metabolic recovery.'
  },
  {
    k: 'water',
    q: 'What is your daily water intake?',
    cat: 'LIFESTYLE',
    desc: 'Hydration primes cellular digestion, nutrient transport, and satiety throughout your culinary day.'
  },
  {
    k: 'activity',
    q: 'Your daily activity level?',
    cat: 'DAILY LIFESTYLE',
    desc: 'Activity multiplier to balance study sessions, walking, and workout routines.',
    o: [
      ['sedentary', 'Sedentary (desk job, minimal motion)'],
      ['light', 'Lightly active (1–3 days light exercise)'],
      ['moderate', 'Moderately active (3–5 days workout)'],
      ['very', 'Very active (6–7 days intensive training)']
    ]
  },
  {
    k: 'diet',
    q: 'Which dietary framework fits you?',
    cat: 'DIETARY FRAMEWORK',
    desc: 'We only pick dishes aligned with your culinary framework.',
    o: [
      ['veg', 'Vegetarian (dairy & eggs ok)'],
      ['nonveg', 'Non-vegetarian'],
      ['vegan', '100% plant-based']
    ]
  },
  {
    k: 'exclusions',
    q: 'Any allergies or foods to avoid?',
    cat: 'FOOD RESTRICTIONS',
    desc: 'We will automatically exclude these ingredients from all your weekly curated recipes and pantry checklists.',
    m: ['peanuts', 'shellfish', 'dairy', 'gluten', 'soy', 'tree nuts', 'eggs', 'nightshades', 'pork']
  }
];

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

function hasValidPlanProfile(profile = {}) {
  return (
    Number(profile.weightKg) > 30 &&
    Number(profile.heightCm) > 100 &&
    Boolean(profile.activity) &&
    Boolean(profile.ageBracket) &&
    Boolean(profile.diet)
  );
}

function getOrCreateSessionId() {
  try {
    let id = localStorage.getItem('planmydiet_session_id');
    if (!id || typeof id !== 'string' || id.length < 6) {
      id = 'pmd_' + Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
      localStorage.setItem('planmydiet_session_id', id);
    }
    return id;
  } catch (e) {
    return 'pmd_anon_' + Date.now();
  }
}

export default function App() {
  // Session Restoration State
  const [sessionRestoring, setSessionRestoring] = useState(true);

  // Questionnaire State
  const [i, setI] = useState(-1);
  const [a, setA] = useState(() => {
    try {
      const saved = localStorage.getItem('planmydiet_answers');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return {
      ageBracket: '25-34',
      sex: 'female',
      heightCm: 175,
      weightKg: 68,
      goal: 'lose',
      sleep: '7-8',
      water: '2.0-3.0',
      activity: 'moderate',
      diet: 'veg',
      exclusions: []
    };
  });

  // Active Plan & Day
  const [plan, setPlan] = useState(null);
  const [d, setD] = useState(0);
  const [viewingMeal, setViewingMeal] = useState(null);

  // Plan Invalidation & Regeneration State
  const [isPlanInvalidated, setIsPlanInvalidated] = useState(() => {
    try {
      return sessionStorage.getItem('planmydiet_plan_invalidated') === '1';
    } catch (e) {
      return false;
    }
  });
  const [isRegeneratingPlan, setIsRegeneratingPlan] = useState(false);
  const [regenerationError, setRegenerationError] = useState('');

  // Grocery State
  const [showGrocery, setShowGrocery] = useState(false);
  const [showFunCorner, setShowFunCorner] = useState(false);
  const [groceryMeals, setGroceryMeals] = useState(() => {
    try {
      const saved = localStorage.getItem('planmydiet_grocery_meals');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });
  const [groceryServings, setGroceryServings] = useState(() => {
    try {
      const saved = localStorage.getItem('planmydiet_grocery_servings');
      return saved ? Math.max(1, Number(saved) || 1) : 1;
    } catch (e) {
      return 1;
    }
  });
  const [groceryChecked, setGroceryChecked] = useState(() => {
    try {
      const saved = localStorage.getItem('planmydiet_grocery_checked');
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      return {};
    }
  });

  // Food Logging State
  const [foodLogs, setFoodLogs] = useState([]);

  // Flow State
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [showHome, setShowHome] = useState(false);
  const [showLoading, setShowLoading] = useState(false);
  const [showWeeklyGoal, setShowWeeklyGoal] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [weekNumber, setWeekNumber] = useState(1);

  // Refs to track latest values across event listeners & async calls
  const planRef = useRef(plan);
  planRef.current = plan;
  const aRef = useRef(a);
  aRef.current = a;
  const dRef = useRef(d);
  dRef.current = d;
  const regenerationInFlightRef = useRef(false);

  // Clear all plan-dependent tracking & grocery caches cleanly
  const resetTrackingAndGroceryState = useCallback(() => {
    setFoodLogs([]);
    setGroceryMeals([]);
    setGroceryServings(1);
    setGroceryChecked({});
    setViewingMeal(null);
    try {
      localStorage.removeItem('planmydiet_grocery_meals');
      localStorage.removeItem('planmydiet_grocery_servings');
      localStorage.removeItem('planmydiet_grocery_checked');
      localStorage.removeItem('planmydiet_completed_meals');
      Object.keys(localStorage).forEach((k) => {
        if (k.startsWith('planmydiet_completed_meals_')) {
          localStorage.removeItem(k);
        }
      });
    } catch (e) {}
  }, []);

  const markPlanInvalidated = useCallback((flag) => {
    setIsPlanInvalidated(flag);
    try {
      if (flag) sessionStorage.setItem('planmydiet_plan_invalidated', '1');
      else sessionStorage.removeItem('planmydiet_plan_invalidated');
    } catch (e) {}
  }, []);

  const s = STEPS[i];
  const set = (k, v) => {
    setA(prev => {
      const next = { ...prev, [k]: v };
      try {
        localStorage.setItem('planmydiet_answers', JSON.stringify(next));
        localStorage.setItem('planmydiet_answers_dirty', '1');
      } catch (e) {}

      // Detect if questionnaire modification invalidates the active meal plan
      const currentPlan = planRef.current;
      if (currentPlan) {
        const oldHash = currentPlan.profileHash || computeProfileHash(currentPlan.profile);
        const newHash = computeProfileHash(next);
        if (oldHash !== newHash) {
          setPlan(null);
          planRef.current = null;
          markPlanInvalidated(true);
          setRegenerationError('');
          resetTrackingAndGroceryState();
          // Notify server to deactivate stale plan immediately
          fetch(apiUrl('/api/plan/invalidate'), {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Session-Id': getOrCreateSessionId()
            }
          }).catch(() => {});
        }
      }

      return next;
    });
  };

  // Centralized API Caller with X-Session-Id
  const call = useCallback(async (url, opt = {}) => {
    const sessionId = getOrCreateSessionId();
    const headers = {
      'Content-Type': 'application/json',
      ...(opt.headers || {}),
      'X-Session-Id': sessionId
    };
    try {
      const r = await fetch(apiUrl(url), { ...opt, headers });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        const errorMsg =
          j.error ||
          (r.status === 500
            ? 'Backend server is not running or unreachable (port 5000). Please check that the server is started.'
            : `Request failed with status ${r.status}`);
        throw new Error(errorMsg);
      }
      return j;
    } catch (err) {
      if (err.name === 'TypeError' || err.message?.includes('Failed to fetch')) {
        throw new Error('Cannot connect to backend server. Please verify the server is running on port 5000.');
      }
      throw err;
    }
  }, []);

  // Navigate explicitly to Landing / Home page
  const navigateHome = useCallback(() => {
    setShowHome(true);
    setShowGrocery(false);
    setShowFunCorner(false);
    setShowFeedback(false);
    setShowWeeklyGoal(false);
    setShowLoading(false);
    setViewingMeal(null);
    setI(-1);
    window.location.hash = '#/home';
  }, []);

  // Parse Hash Route
  const parseHashRoute = useCallback((hashStr, currentPlan) => {
    const hash = (hashStr || '').replace(/^#\/?/, '').trim();
    const parts = hash.split('/').filter(Boolean);
    const primary = parts[0] || '';

    if (primary === 'home' || primary === 'landing') {
      return { view: 'home' };
    }
    if (primary === 'fun-corner' || primary === 'funcorner') {
      return { view: 'fun-corner' };
    }
    if (primary === 'grocery') {
      return { view: 'grocery' };
    }
    if (primary === 'feedback') {
      return { view: 'feedback' };
    }
    if (primary === 'goal') {
      return { view: 'goal' };
    }
    if (primary === 'loading') {
      return { view: 'loading' };
    }
    if (primary === 'recipe' && parts[1] !== undefined && parts[2]) {
      const dayIdx = parseInt(parts[1], 10);
      const slot = parts[2];
      return { view: 'recipe', dayIdx: isNaN(dayIdx) ? 0 : dayIdx, slot };
    }
    if (primary === 'dashboard') {
      const dayIdx = parts[1] !== undefined ? parseInt(parts[1], 10) : 0;
      return { view: 'dashboard', dayIdx: isNaN(dayIdx) ? 0 : dayIdx };
    }
    if (primary === 'questionnaire') {
      const stepIdx = parts[1] !== undefined ? parseInt(parts[1], 10) : 0;
      return { view: 'questionnaire', stepIdx: isNaN(stepIdx) ? 0 : stepIdx };
    }

    if (currentPlan) {
      return { view: 'dashboard', dayIdx: 0 };
    }
    return { view: 'landing' };
  }, []);

  // Regenerate 7-day plan in-place on Dashboard without browser reload
  const regeneratePlanOnDashboard = useCallback(async (profileOverride = null) => {
    if (regenerationInFlightRef.current) return;
    const targetProfile = profileOverride || aRef.current;
    if (!hasValidPlanProfile(targetProfile)) return;

    regenerationInFlightRef.current = true;
    setIsRegeneratingPlan(true);
    setRegenerationError('');
    setBusy(true);
    setPlan(null);
    planRef.current = null;
    resetTrackingAndGroceryState();

    try {
      const generatedPlan = await call('/api/plan', {
        method: 'POST',
        body: JSON.stringify(targetProfile)
      });
      setPlan(generatedPlan);
      planRef.current = generatedPlan;
      setWeekNumber(generatedPlan.weekNumber || 1);
      markPlanInvalidated(false);
      try { localStorage.removeItem('planmydiet_answers_dirty'); } catch (e) {}
    } catch (e) {
      setRegenerationError(e.message || 'Could not regenerate meal plan');
    } finally {
      regenerationInFlightRef.current = false;
      setIsRegeneratingPlan(false);
      setBusy(false);
    }
  }, [call, resetTrackingAndGroceryState, markPlanInvalidated]);

  // Apply parsed route to React state
  const applyRoute = useCallback((route, activePlan) => {
    const invalidFlag = (() => {
      try {
        return sessionStorage.getItem('planmydiet_plan_invalidated') === '1';
      } catch (e) {
        return false;
      }
    })();

    const activeHash = activePlan
      ? activePlan.profileHash || computeProfileHash(activePlan.profile)
      : null;
    const curHash = computeProfileHash(aRef.current);
    const planIsStale = Boolean(
      (activePlan && activeHash !== curHash) || (!activePlan && invalidFlag)
    );

    if (route.view === 'home') {
      setShowHome(true);
      setShowGrocery(false);
      setShowFunCorner(false);
      setShowFeedback(false);
      setShowWeeklyGoal(false);
      setShowLoading(false);
      setViewingMeal(null);
      setI(-1);
    } else if (route.view === 'fun-corner') {
      setShowHome(false);
      setShowFunCorner(true);
      setShowGrocery(false);
      setShowFeedback(false);
      setShowWeeklyGoal(false);
      setViewingMeal(null);
    } else if (route.view === 'grocery') {
      setShowHome(false);
      setShowFunCorner(false);
      setShowGrocery(true);
      setShowFeedback(false);
      setShowWeeklyGoal(false);
      setViewingMeal(null);
    } else if (route.view === 'feedback') {
      setShowHome(false);
      setShowFunCorner(false);
      setShowFeedback(true);
      setShowGrocery(false);
      setShowWeeklyGoal(false);
      setViewingMeal(null);
    } else if (route.view === 'goal') {
      setShowHome(false);
      setShowFunCorner(false);
      if (planIsStale && hasValidPlanProfile(aRef.current)) {
        setShowWeeklyGoal(false);
        setViewingMeal(null);
        setI(-1);
        window.location.hash = '#/dashboard/0';
        regeneratePlanOnDashboard(aRef.current);
        return;
      }
      setShowWeeklyGoal(true);
      setShowGrocery(false);
      setShowFeedback(false);
      setViewingMeal(null);
    } else if (route.view === 'recipe') {
      setShowHome(false);
      setShowFunCorner(false);
      setShowGrocery(false);
      setShowFeedback(false);
      setShowWeeklyGoal(false);
      const targetDay = Math.max(0, Math.min(6, route.dayIdx));
      setD(targetDay);
      if (planIsStale && hasValidPlanProfile(aRef.current)) {
        setViewingMeal(null);
        setI(-1);
        window.location.hash = `#/dashboard/${targetDay}`;
        regeneratePlanOnDashboard(aRef.current);
        return;
      }
      if (activePlan && activePlan.days && activePlan.days[targetDay]) {
        const found = activePlan.days[targetDay].meals?.find(m => m.slot === route.slot);
        if (found) {
          setViewingMeal(found);
        }
      }
    } else if (route.view === 'dashboard') {
      setShowHome(false);
      setShowFunCorner(false);
      setShowGrocery(false);
      setShowFeedback(false);
      setShowWeeklyGoal(false);
      setViewingMeal(null);
      const targetDay = Math.max(0, Math.min(6, route.dayIdx));
      setD(targetDay);
      setI(-1);
      if (planIsStale && hasValidPlanProfile(aRef.current)) {
        regeneratePlanOnDashboard(aRef.current);
      }
    } else if (route.view === 'questionnaire') {
      setShowHome(false);
      setShowFunCorner(false);
      setShowGrocery(false);
      setShowFeedback(false);
      setShowWeeklyGoal(false);
      setViewingMeal(null);
      setI(Math.max(0, Math.min(STEPS.length - 1, route.stepIdx)));
    } else if (route.view === 'landing') {
      setShowHome(false);
      setShowFunCorner(false);
      setShowGrocery(false);
      setShowFeedback(false);
      setShowWeeklyGoal(false);
      setViewingMeal(null);
      setI(-1);
    }
  }, [regeneratePlanOnDashboard]);

  // RESTORE SESSION ON APP MOUNT
  useEffect(() => {
    let isMounted = true;

    async function restoreSession() {
      try {
        const data = await call('/api/session');
        if (!isMounted) return;

        // Preserve unsaved local edits if page refreshed mid-questionnaire
        let resolvedProfile = aRef.current;
        const isDirty = (() => {
          try {
            return localStorage.getItem('planmydiet_answers_dirty') === '1';
          } catch (e) {
            return false;
          }
        })();

        if (data.session && data.session.profile && !isDirty) {
          resolvedProfile = { ...aRef.current, ...data.session.profile };
          setA(resolvedProfile);
          aRef.current = resolvedProfile;
          try { localStorage.setItem('planmydiet_answers', JSON.stringify(resolvedProfile)); } catch (e) {}
        }

        // Validate restored plan against resolved profile
        let restoredPlan = data.plan || null;
        const planHash = restoredPlan
          ? (restoredPlan.profileHash || computeProfileHash(restoredPlan.profile))
          : null;
        const resolvedHash = computeProfileHash(resolvedProfile);
        const isStale = Boolean(
          data.isPlanStale || (restoredPlan && planHash && planHash !== resolvedHash)
        );

        if (isStale) {
          restoredPlan = null;
          setPlan(null);
          planRef.current = null;
          markPlanInvalidated(true);
          resetTrackingAndGroceryState();
          call('/api/plan/invalidate', { method: 'POST' }).catch(() => {});
        } else if (restoredPlan) {
          setPlan(restoredPlan);
          planRef.current = restoredPlan;
          markPlanInvalidated(false);
          if (data.weekNumber) {
            setWeekNumber(data.weekNumber);
          }
          if (Array.isArray(data.foodLogs)) {
            setFoodLogs(data.foodLogs);
          }
          if (data.groceryState) {
            if (Array.isArray(data.groceryState.meals)) {
              setGroceryMeals(data.groceryState.meals);
              try { localStorage.setItem('planmydiet_grocery_meals', JSON.stringify(data.groceryState.meals)); } catch (e) {}
            }
            if (data.groceryState.servings) {
              const s = Math.max(1, Number(data.groceryState.servings) || 1);
              setGroceryServings(s);
              try { localStorage.setItem('planmydiet_grocery_servings', String(s)); } catch (e) {}
            }
            if (data.groceryState.checked) {
              setGroceryChecked(data.groceryState.checked);
              try { localStorage.setItem('planmydiet_grocery_checked', JSON.stringify(data.groceryState.checked)); } catch (e) {}
            }
          }
        }

        // Determine Route
        const currentHash = window.location.hash;
        let route;
        if (currentHash && currentHash !== '#' && currentHash !== '#/') {
          route = parseHashRoute(currentHash, restoredPlan);
        } else if (restoredPlan || isStale) {
          // Existing user with active or invalidated plan goes to dashboard
          route = { view: 'dashboard', dayIdx: 0 };
          window.location.hash = '#/dashboard/0';
        } else if (data.session && data.session.active_route) {
          route = parseHashRoute(data.session.active_route, restoredPlan);
        } else {
          route = { view: 'landing' };
        }

        applyRoute(route, restoredPlan);
      } catch (err) {
        console.warn('Session restore note:', err);
        const route = parseHashRoute(window.location.hash, null);
        applyRoute(route, null);
      } finally {
        if (isMounted) setSessionRestoring(false);
      }
    }

    restoreSession();

    return () => {
      isMounted = false;
    };
  }, [call, parseHashRoute, applyRoute, markPlanInvalidated, resetTrackingAndGroceryState]);

  // DASHBOARD STALENESS GUARD: Detect any mismatch & regenerate without reload
  const isOnDashboardView =
    !sessionRestoring &&
    !showHome &&
    !showGrocery &&
    !showFunCorner &&
    !showLoading &&
    !showWeeklyGoal &&
    !showFeedback &&
    i < 0;

  useEffect(() => {
    if (!isOnDashboardView) return;

    if (plan) {
      const planHash = plan.profileHash || computeProfileHash(plan.profile);
      const currentHash = computeProfileHash(a);
      if (planHash !== currentHash && !regenerationInFlightRef.current) {
        regeneratePlanOnDashboard(a);
      }
    } else if (
      isPlanInvalidated &&
      !isRegeneratingPlan &&
      !regenerationError &&
      !regenerationInFlightRef.current &&
      hasValidPlanProfile(a)
    ) {
      regeneratePlanOnDashboard(a);
    }
  }, [
    isOnDashboardView,
    plan,
    a,
    isPlanInvalidated,
    isRegeneratingPlan,
    regenerationError,
    regeneratePlanOnDashboard
  ]);

  // LISTEN TO HASH CHANGES (Back/Forward buttons)
  useEffect(() => {
    const handleHashChange = () => {
      const route = parseHashRoute(window.location.hash, planRef.current);
      applyRoute(route, planRef.current);

      // Notify server of active route in background
      call('/api/session/route', {
        method: 'PATCH',
        body: JSON.stringify({ active_route: window.location.hash })
      }).catch(() => {});
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [call, parseHashRoute, applyRoute]);

  // AUTO-SAVE QUESTIONNAIRE PROGRESS
  useEffect(() => {
    if (sessionRestoring) return;
    const timer = setTimeout(() => {
      call('/api/session', {
        method: 'POST',
        body: JSON.stringify({
          profile: a,
          active_route: window.location.hash
        })
      })
        .then(() => {
          try { localStorage.removeItem('planmydiet_answers_dirty'); } catch (e) {}
        })
        .catch(() => {});
    }, 500);

    return () => clearTimeout(timer);
  }, [a, sessionRestoring, call]);

  // GENERATE MEAL PLAN
  const generate = async () => {
    setBusy(true);
    setShowLoading(true);
    setErr('');
    setRegenerationError('');
    setPlan(null);
    planRef.current = null;
    setD(0);
    resetTrackingAndGroceryState();
    window.location.hash = '#/loading';
    try {
      const generatedPlan = await call('/api/plan', {
        method: 'POST',
        body: JSON.stringify(a)
      });
      setPlan(generatedPlan);
      planRef.current = generatedPlan;
      setWeekNumber(generatedPlan.weekNumber || 1);
      markPlanInvalidated(false);
      try { localStorage.removeItem('planmydiet_answers_dirty'); } catch (e) {}
    } catch (e) {
      setErr(e.message);
      setShowLoading(false);
    }
    setBusy(false);
  };

  // GENERATE NEXT WEEK AFTER FEEDBACK
  const handleGenerateNextWeek = async (feedbackData) => {
    setBusy(true);
    setShowLoading(true);
    setShowFeedback(false);
    setErr('');
    setRegenerationError('');
    setPlan(null);
    planRef.current = null;
    resetTrackingAndGroceryState();
    try {
      // 1. Persist feedback to backend
      await call('/api/feedback', {
        method: 'POST',
        body: JSON.stringify(feedbackData)
      }).catch(() => {});

      // 2. Generate new week plan incorporating kept (preferred) and swapped (avoided) meals
      const preferredDishes = feedbackData?.preferredDishes || [];
      const avoidDishes = feedbackData?.avoidDishes || [];

      const generatedPlan = await call('/api/plan', {
        method: 'POST',
        body: JSON.stringify({
          ...a,
          isNextWeek: true,
          preferredDishes,
          avoidDishes,
          userWrittenFeedback: feedbackData?.userWrittenFeedback || feedbackData?.notes || '',
          feedback: feedbackData
        })
      });
      setPlan(generatedPlan);
      planRef.current = generatedPlan;
      setWeekNumber(generatedPlan.weekNumber || (weekNumber + 1));
      markPlanInvalidated(false);
      setD(0);
      setShowWeeklyGoal(false);
      window.location.hash = '#/dashboard/0';
    } catch (e) {
      setErr(e.message);
    }
    setShowLoading(false);
    setBusy(false);
  };

  // FOOD LOGGING HANDLERS
  const handleSaveFoodLog = async (logPayload) => {
    try {
      const activePlanId = planRef.current?.planId || null;
      const payloadWithPlan = { ...logPayload, planId: activePlanId };
      let savedLog;
      if (logPayload.id) {
        savedLog = await call(`/api/logs/${logPayload.id}`, {
          method: 'PUT',
          body: JSON.stringify(payloadWithPlan)
        });
        setFoodLogs(prev => prev.map(l => (l.id === logPayload.id ? savedLog : l)));
      } else {
        savedLog = await call('/api/logs', {
          method: 'POST',
          body: JSON.stringify(payloadWithPlan)
        });
        setFoodLogs(prev => [savedLog, ...prev]);
      }

      // Sync plan-scoped completed meal indicator
      try {
        const key = `${savedLog.dayIdx}-${savedLog.slot}`;
        const storageKey = activePlanId
          ? `planmydiet_completed_meals_${activePlanId}`
          : 'planmydiet_completed_meals';
        const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
        saved[key] = true;
        localStorage.setItem(storageKey, JSON.stringify(saved));
      } catch (e) {}

      return savedLog;
    } catch (err) {
      console.error('Failed to save food log:', err);
      throw err;
    }
  };

  const handleDeleteFoodLog = async (logId) => {
    try {
      const toDelete = foodLogs.find(l => l.id === logId);
      const activePlanId = planRef.current?.planId || null;
      await call(`/api/logs/${logId}`, { method: 'DELETE' });
      setFoodLogs(prev => prev.filter(l => l.id !== logId));

      if (toDelete) {
        try {
          const key = `${toDelete.dayIdx}-${toDelete.slot}`;
          const storageKey = activePlanId
            ? `planmydiet_completed_meals_${activePlanId}`
            : 'planmydiet_completed_meals';
          const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
          delete saved[key];
          localStorage.setItem(storageKey, JSON.stringify(saved));
        } catch (e) {}
      }
    } catch (err) {
      console.error('Failed to delete food log:', err);
      throw err;
    }
  };

  // GROCERY LIST HANDLERS
  const syncGroceryToServer = useCallback((meals, servings, checked) => {
    call('/api/grocery/sync', {
      method: 'POST',
      body: JSON.stringify({ meals, servings, checked })
    }).catch(() => {});
  }, [call]);

  const handleAddMealToGrocery = (mealObj) => {
    const mealKey = mealObj.mealId || `${mealObj.dayIdx}-${mealObj.slot}`;
    setGroceryMeals(prev => {
      if (prev.some(m => (m.mealId || `${m.dayIdx}-${m.slot}`) === mealKey)) {
        return prev;
      }
      const next = [...prev, { ...mealObj, mealId: mealKey }];
      try { localStorage.setItem('planmydiet_grocery_meals', JSON.stringify(next)); } catch (e) {}
      syncGroceryToServer(next, groceryServings, groceryChecked);
      return next;
    });
  };

  const handleRemoveMealFromGrocery = (mealKey) => {
    setGroceryMeals(prev => {
      const next = prev.filter(m => (m.mealId || `${m.dayIdx}-${m.slot}`) !== mealKey);
      try { localStorage.setItem('planmydiet_grocery_meals', JSON.stringify(next)); } catch (e) {}
      syncGroceryToServer(next, groceryServings, groceryChecked);
      return next;
    });
  };

  const handleToggleMealGrocery = (mealKey, meal, dayName) => {
    setGroceryMeals(prev => {
      const exists = prev.some(m => (m.mealId || `${m.dayIdx}-${m.slot}`) === mealKey);
      let next;
      if (exists) {
        next = prev.filter(m => (m.mealId || `${m.dayIdx}-${m.slot}`) !== mealKey);
      } else {
        next = [...prev, { mealId: mealKey, slot: meal.slot, dayName, meal }];
      }
      try { localStorage.setItem('planmydiet_grocery_meals', JSON.stringify(next)); } catch (e) {}
      syncGroceryToServer(next, groceryServings, groceryChecked);
      return next;
    });
  };

  const handleToggleGroceryChecked = (itemKey) => {
    setGroceryChecked(prev => {
      const next = { ...prev, [itemKey]: !prev[itemKey] };
      try { localStorage.setItem('planmydiet_grocery_checked', JSON.stringify(next)); } catch (e) {}
      syncGroceryToServer(groceryMeals, groceryServings, next);
      return next;
    });
  };

  const handleServingsChange = (val) => {
    const s = Math.max(1, Math.min(12, val));
    setGroceryServings(s);
    try { localStorage.setItem('planmydiet_grocery_servings', String(s)); } catch (e) {}
    syncGroceryToServer(groceryMeals, s, groceryChecked);
  };

  const handleClearGrocery = () => {
    setGroceryMeals([]);
    setGroceryChecked({});
    try {
      localStorage.removeItem('planmydiet_grocery_meals');
      localStorage.removeItem('planmydiet_grocery_checked');
    } catch (e) {}
    syncGroceryToServer([], groceryServings, {});
  };

  // 0. Initial Restoration Screen
  if (sessionRestoring) {
    return (
      <div className="pmd-restore-screen">
        <div className="pmd-restore-card">
          <div className="pmd-restore-brand">
            <span role="img" aria-label="leaf">🌿</span>
            <span>PlanMyDiet</span>
          </div>
          <div className="pmd-restore-spinner" />
          <p className="pmd-restore-text">Restoring your personalized nutrition workspace…</p>
          <p className="pmd-restore-subtext">Calibrating biometrics and meal rhythm</p>
        </div>
      </div>
    );
  }

  // 0b. Explicit Home / Landing Page View (e.g. tapping PlanMyDiet brand link)
  if (showHome) {
    return (
      <LandingPage
        onStart={() => {
          setShowHome(false);
          setI(0);
          window.location.hash = '#/questionnaire/0';
        }}
      />
    );
  }

  // 1. Grocery List View
  if (showGrocery) {
    return (
      <GroceryListPage
        addedMeals={groceryMeals}
        servings={groceryServings}
        onServingsChange={handleServingsChange}
        checkedItems={groceryChecked}
        onToggleChecked={handleToggleGroceryChecked}
        onRemoveMeal={handleRemoveMealFromGrocery}
        onClearGrocery={handleClearGrocery}
        weekNumber={weekNumber}
        onBack={() => {
          setShowGrocery(false);
          window.location.hash = `#/dashboard/${d}`;
        }}
      />
    );
  }

  // 1b. Fun Corner View
  if (showFunCorner) {
    return (
      <FunCornerPage
        plan={plan}
        foodLogs={foodLogs}
        currentDayIdx={d}
        onBack={() => {
          setShowFunCorner(false);
          window.location.hash = `#/dashboard/${d}`;
        }}
        onNavigateDashboard={() => {
          setShowFunCorner(false);
          window.location.hash = `#/dashboard/${d}`;
        }}
        onOpenLogModal={() => {
          setShowFunCorner(false);
          window.location.hash = `#/dashboard/${d}`;
        }}
      />
    );
  }

  // 2. Loading & Plan Creation Milestone Page
  if (showLoading) {
    return (
      <PlanReadyLoadingPage
        busy={busy}
        exclusions={a.exclusions}
        onHome={navigateHome}
        onProceed={() => {
          setShowLoading(false);
          setI(-1);
          setShowWeeklyGoal(true);
          window.location.hash = '#/goal';
        }}
        onBack={() => {
          setShowLoading(false);
          setI(STEPS.length - 1);
          window.location.hash = '#/questionnaire/' + (STEPS.length - 1);
        }}
      />
    );
  }

  // 3. Weekly Goal & Nutritional Strategy Page
  if (showWeeklyGoal && plan) {
    return (
      <WeeklyGoalPage
        plan={plan}
        onHome={navigateHome}
        onStartPlan={() => {
          setShowWeeklyGoal(false);
          setI(-1);
          window.location.hash = '#/dashboard/0';
        }}
        onGrocery={() => {
          window.location.hash = '#/grocery';
        }}
        onOpenFunCorner={() => {
          setShowFunCorner(true);
          window.location.hash = '#/fun-corner';
        }}
        onBack={() => {
          setShowWeeklyGoal(false);
          setShowLoading(true);
          window.location.hash = '#/loading';
        }}
      />
    );
  }

  // 4. Weekly Feedback & Progress Page
  if (showFeedback && plan) {
    const completedDict = (() => {
      try {
        const key = plan.planId ? `planmydiet_completed_meals_${plan.planId}` : 'planmydiet_completed_meals';
        const saved = JSON.parse(localStorage.getItem(key) || '{}');
        foodLogs.forEach((l) => {
          saved[`${l.dayIdx}-${l.slot}`] = true;
        });
        return saved;
      } catch (e) {
        return {};
      }
    })();
    return (
      <WeeklyFeedbackPage
        plan={plan}
        foodLogs={foodLogs}
        completedMeals={completedDict}
        onBack={() => {
          setShowFeedback(false);
          window.location.hash = `#/dashboard/${d}`;
        }}
        onGrocery={() => {
          setShowFeedback(false);
          window.location.hash = '#/grocery';
        }}
        onGenerateNextWeek={handleGenerateNextWeek}
        weekNumber={weekNumber}
      />
    );
  }

  // 5. Questionnaire Pages Flow (when actively stepping through onboarding)
  if (i >= 0) {
    const ok =
      s.k === 'bmi'
        ? true
        : s.m
        ? true
        : s.k === 'heightCm' || s.k === 'weightKg'
        ? true
        : !!a[s.k];
    const last = i === STEPS.length - 1;

    const navigateQuestionnaire = (stepIdx) => {
      if (stepIdx < 0) {
        navigateHome();
      } else if (stepIdx < STEPS.length) {
        setI(stepIdx);
        window.location.hash = `#/questionnaire/${stepIdx}`;
      }
    };

    return (
      <div className="q-page-wrapper">
        {/* Top Tracking Navigation Bar */}
        <QuestionnaireNav
          currentStep={i}
          totalSteps={STEPS.length}
          onBack={() => navigateQuestionnaire(i - 1)}
          onHome={navigateHome}
        />

        {/* Page Body: Special BMI Step vs Other Questions */}
        {s.k === 'bmi' ? (
          <BmiAnalysisPage
            a={a}
            set={set}
            onNext={() => navigateQuestionnaire(i + 1)}
            onBack={() => navigateQuestionnaire(i - 1)}
          />
        ) : (
          <QuestionnaireStep
            step={s}
            stepIndex={i}
            totalSteps={STEPS.length}
            answers={a}
            onChange={set}
            error={err}
          />
        )}

        {/* Sticky Bottom Continue Bar */}
        <footer className="q-bottom-bar">
          <div className="q-bottom-inner">
            <div className="q-reassurance-text">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
              <span>Based on what you shared. Mindful nutrition pacing.</span>
            </div>

            <button
              className="q-continue-btn"
              disabled={!ok || busy}
              onClick={() => (last ? generate() : navigateQuestionnaire(i + 1))}
            >
              <span>{last ? (busy ? 'Building your plan…' : 'Generate plan') : 'Continue'}</span>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </button>
          </div>
        </footer>
      </div>
    );
  }

  // 6. Interactive 7-Day Plan Dashboard (including skeleton state while regenerating)
  if (plan || isRegeneratingPlan || (isPlanInvalidated && hasValidPlanProfile(a)) || regenerationError) {
    return (
      <PlanDashboard
        plan={plan}
        d={d}
        setD={(newD) => {
          setD(newD);
          window.location.hash = `#/dashboard/${newD}`;
        }}
        onGrocery={() => {
          window.location.hash = '#/grocery';
        }}
        onOpenFunCorner={() => {
          setShowFunCorner(true);
          window.location.hash = '#/fun-corner';
        }}
        onBack={() => {
          if (plan) {
            setShowWeeklyGoal(true);
            window.location.hash = '#/goal';
          }
        }}
        busy={busy}
        groceryMeals={groceryMeals}
        onAddMealToGrocery={handleAddMealToGrocery}
        onToggleMealGrocery={handleToggleMealGrocery}
        onOpenFeedback={() => {
          window.location.hash = '#/feedback';
        }}
        foodLogs={foodLogs}
        onSaveFoodLog={handleSaveFoodLog}
        onDeleteFoodLog={handleDeleteFoodLog}
        viewingMeal={viewingMeal}
        setViewingMeal={(m) => {
          setViewingMeal(m);
          if (m) {
            window.location.hash = `#/recipe/${d}/${m.slot}`;
          } else {
            window.location.hash = `#/dashboard/${d}`;
          }
        }}
        onNavigateRecipe={(targetD, targetSlot, targetMeal) => {
          setD(targetD);
          setViewingMeal(targetMeal);
          window.location.hash = `#/recipe/${targetD}/${targetSlot}`;
        }}
        isRegenerating={isRegeneratingPlan}
        regenerationError={regenerationError}
        profile={a}
        onRetryRegenerate={() => regeneratePlanOnDashboard(a)}
        onEditQuestionnaire={() => {
          setRegenerationError('');
          setI(8);
          window.location.hash = '#/questionnaire/8';
        }}
      />
    );
  }

  // 7. Default Landing Page (for users without an active plan)
  return (
    <LandingPage
      onStart={() => {
        setShowHome(false);
        setI(0);
        window.location.hash = '#/questionnaire/0';
      }}
    />
  );
}
