import React from 'react';
import './Questionnaire.css';

export default function WeeklyGoalPage({ plan, onStartPlan, onGrocery, onBack, onHome }) {
  const { profile = {}, targets = {} } = plan || {};
  const goal = profile.goal || 'lose';

  const GOAL_META = {
    lose: {
      title: 'Gradual Weight Loss & Fat Burn',
      tag: 'CALORIC DEFICIT PROTOCOL',
      desc: 'Safe, sustainable deficit designed to burn adipose tissue while preserving lean muscle mass and vital energy.',
      milestone: 'Target 0.4 – 0.6 kg steady fat reduction this week',
      deficitText: 'Calibrated with a -500 kcal deficit from your daily expenditure to keep hunger hormones balanced.'
    },
    maintain: {
      title: 'Metabolic Balance & Vitality',
      tag: 'ISO-CALORIC EQUILIBRIUM',
      desc: 'Balanced nutrition matching your total daily energy expenditure for peak athletic stamina, digestion, and focus.',
      milestone: 'Maintain baseline weight while enhancing metabolic flexibility',
      deficitText: 'Exact caloric alignment to maintain cellular homeostasis and steady blood glucose.'
    },
    muscle: {
      title: 'Hypertrophy & Lean Muscle Gain',
      tag: 'PROTEIN HYPER-NUTRITIVE',
      desc: 'Elevated amino acid distribution and high carbohydrate density to fuel intense training and rapid myofibrillar repair.',
      milestone: 'Target +0.25 kg clean lean mass progress this week',
      deficitText: 'Controlled +250 kcal surplus focused on muscle protein synthesis rather than excess adiposity.'
    },
    gain: {
      title: 'Healthy Weight Gain & Tissue Recovery',
      tag: 'NOURISHING SURPLUS PROTOCOL',
      desc: 'Wholesome, easily assimilated caloric surplus to restore healthy body mass, joint resilience, and thermal regulation.',
      milestone: 'Target +0.3 – 0.5 kg healthy weight recovery this week',
      deficitText: 'Nutrient-rich +400 kcal surplus from whole grains, healthy lipids, and complete proteins.'
    }
  };

  const currentGoalMeta = GOAL_META[goal] || GOAL_META.lose;

  // Nutritional calculations
  const dailyKcal = targets.kcal || 2000;
  const proteinG = targets.proteinG || 120;
  const carbsG = Math.round((dailyKcal * 0.45) / 4);
  const fatsG = Math.round((dailyKcal * 0.28) / 9);

  return (
    <div className="q-weekly-wrapper">
      {/* Top Navbar */}
      <header className="q-navbar">
        <div className="q-navbar-inner">
          <div className="q-nav-left">
            <button className="q-back-btn" onClick={onBack} title="Back" aria-label="Go back">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
              </svg>
            </button>
            <div
              className="q-brand-logo"
              onClick={onHome || onBack}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  (onHome || onBack)();
                }
              }}
              role="button"
              tabIndex={0}
              title="PlanMyDiet Home"
              aria-label="Go to PlanMyDiet Home"
            >
              <div className="q-brand-icon">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M11 20A7 7 0 0 1 4 13c0-4 3.5-7.5 7-10 3.5 2.5 7 6 7 10a7 7 0 0 1-7 7z" />
                  <path d="M11 10v10" />
                </svg>
              </div>
              <span className="q-brand-text">PlanMyDiet</span>
            </div>
          </div>

          <div className="q-nav-right">
            <button className="q-profile-avatar" title="Guest Profile" aria-label="Profile">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="q-weekly-content">
        <div className="q-eyebrow-pill">
          <span className="dot" />
          <span>WEEK 1 STRATEGY & NUTRITIONAL ROADMAP</span>
        </div>

        <h1 className="q-headline" style={{ fontSize: '36px', marginBottom: '8px' }}>
          Your Weekly Nutrition Strategy
        </h1>
        <p className="q-subheadline" style={{ maxWidth: '580px', marginBottom: '24px' }}>
          Every dish this week is calibrated to hit your exact calorie and macronutrient targets while adhering to your dietary restrictions.
        </p>

        {/* Hero Goal Card */}
        <div className="q-weekly-hero-card">
          <div className="q-weekly-hero-top">
            <div>
              <span className="q-weekly-goal-tag">{currentGoalMeta.tag}</span>
              <h2 className="q-weekly-goal-title">{currentGoalMeta.title}</h2>
              <p className="q-weekly-goal-desc">{currentGoalMeta.desc}</p>
            </div>

            <div className="q-weekly-cal-badge">
              <div className="q-weekly-cal-num">{dailyKcal.toLocaleString()}</div>
              <div className="q-weekly-cal-label">Kcal / Day</div>
            </div>
          </div>

          {/* 4-Column Macronutrient Targets Grid */}
          <div className="q-weekly-macros-grid">
            <div className="q-macro-target-card">
              <div className="q-macro-target-val">{dailyKcal}</div>
              <div className="q-macro-target-name">Daily Energy</div>
              <p className="q-macro-target-sub">BMR: {targets.bmr || '–'} kcal</p>
            </div>

            <div className="q-macro-target-card">
              <div className="q-macro-target-val">{proteinG}g</div>
              <div className="q-macro-target-name">Target Protein</div>
              <p className="q-macro-target-sub">~{Math.round((proteinG * 4 / dailyKcal) * 100)}% of intake</p>
            </div>

            <div className="q-macro-target-card">
              <div className="q-macro-target-val">~{carbsG}g</div>
              <div className="q-macro-target-name">Complex Carbs</div>
              <p className="q-macro-target-sub">Slow glycogen release</p>
            </div>

            <div className="q-macro-target-card">
              <div className="q-macro-target-val">~{fatsG}g</div>
              <div className="q-macro-target-name">Healthy Fats</div>
              <p className="q-macro-target-sub">Hormonal balance</p>
            </div>
          </div>

          {/* Quick Profile Indicators */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginTop: '18px', paddingTop: '16px', borderTop: '1px dashed var(--q-border)' }}>
            <span style={{ fontSize: '12px', background: 'var(--q-sand)', padding: '5px 12px', borderRadius: '9999px', color: 'var(--q-text-muted)' }}>
              💧 Water: <strong>{profile.water ? profile.water + ' Liters' : '2.0 – 3.0 L'}</strong>
            </span>
            <span style={{ fontSize: '12px', background: 'var(--q-sand)', padding: '5px 12px', borderRadius: '9999px', color: 'var(--q-text-muted)' }}>
              🥗 Diet: <strong>{profile.diet === 'veg' ? 'Vegetarian' : profile.diet === 'vegan' ? 'Vegan' : 'Non-Vegetarian'}</strong>
            </span>
            <span style={{ fontSize: '12px', background: 'var(--q-sand)', padding: '5px 12px', borderRadius: '9999px', color: 'var(--q-text-muted)' }}>
              🛡️ Excluded: <strong>{profile.exclusions?.length ? profile.exclusions.join(', ') : 'None'}</strong>
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="q-weekly-actions">
          <button className="q-weekly-btn-primary" onClick={onStartPlan}>
            <span>Explore Day-by-Day Meal Plan</span>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="5" y1="12" x2="19" y2="12" />
              <polyline points="12 5 19 12 12 19" />
            </svg>
          </button>

          <button className="q-weekly-btn-secondary" onClick={onGrocery}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="9" cy="21" r="1" />
              <circle cx="20" cy="21" r="1" />
              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
            </svg>
            <span>View Grocery List</span>
          </button>
        </div>
      </main>
    </div>
  );
}
