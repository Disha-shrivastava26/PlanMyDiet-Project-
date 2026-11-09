import React, { useEffect } from 'react';
import './Questionnaire.css';

export default function BmiAnalysisPage({ a, set, onNext, onBack }) {
  const heightM = (a.heightCm || 170) / 100;
  const weightKg = a.weightKg || 68;
  const bmi = weightKg / (heightM * heightM);
  const roundedBmi = Math.round(bmi * 10) / 10;

  let category = 'normal';
  let categoryLabel = 'Healthy Weight';
  let recommendedGoal = 'maintain';
  let adviceHeading = 'Optimal Metabolic Health Baseline';
  let adviceText =
    'Your BMI is within the healthy reference bracket (18.5 – 24.9). You have an ideal foundation for daily metabolic vitality. We recommend Maintain Weight for steady energy or Build Muscle for lean body recomposition.';

  if (bmi < 18.5) {
    category = 'underweight';
    categoryLabel = 'Underweight';
    recommendedGoal = 'gain';
    adviceHeading = 'Nutritional Surplus & Recovery Recommended';
    adviceText =
      'Your BMI is below optimal baseline thresholds. To build energy reserves, promote hormonal balance, and foster lean tissue, we recommend choosing Healthy Weight Gain or Build Muscle with nutrient-dense, balanced meals.';
  } else if (bmi >= 25 && bmi < 30) {
    category = 'overweight';
    categoryLabel = 'Overweight';
    recommendedGoal = 'lose';
    adviceHeading = 'Gradual Healthy Deficit Recommended';
    adviceText =
      'Your BMI is in the overweight zone. To alleviate metabolic strain and achieve sustainable fat loss without muscle sacrifice, we recommend choosing Lose Weight with high-satiety protein and complex fiber.';
  } else if (bmi >= 30) {
    category = 'obese';
    categoryLabel = 'Obesity Range';
    recommendedGoal = 'lose';
    adviceHeading = 'Calibrated Fat Loss & Blood Sugar Stabilization';
    adviceText =
      'Your biometrics suggest an opportunity for metabolic relief. We strongly recommend selecting Lose Weight to lower systemic inflammation, balance insulin response, and restore effortless joint mobility.';
  }

  // Pre-select recommended goal if none chosen yet or default
  useEffect(() => {
    if (!a.goal) {
      set('goal', recommendedGoal);
    }
  }, [recommendedGoal, a.goal, set]);

  // Marker percentage clamped between 4% and 96%
  const gaugePct = Math.min(96, Math.max(4, ((roundedBmi - 15) / (35 - 15)) * 100));

  const GOALS = [
    {
      k: 'lose',
      title: 'Lose Weight',
      desc: 'Mindful caloric deficit with high protein for maximum fat loss & satiety',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="23 18 13.5 8.5 8.5 13.5 1 6" />
          <polyline points="17 18 23 18 23 12" />
        </svg>
      )
    },
    {
      k: 'maintain',
      title: 'Maintain Weight',
      desc: 'Exact energy balance to preserve lean mass and stabilize energy',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <line x1="8" y1="12" x2="16" y2="12" />
        </svg>
      )
    },
    {
      k: 'muscle',
      title: 'Build Muscle',
      desc: 'Moderate hyper-nutritive surplus with elevated protein synthesis',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8h1a4 4 0 0 1 0 8h-1" />
          <path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z" />
          <line x1="6" y1="1" x2="6" y2="4" />
          <line x1="10" y1="1" x2="10" y2="4" />
          <line x1="14" y1="1" x2="14" y2="4" />
        </svg>
      )
    },
    {
      k: 'gain',
      title: 'Gain Weight',
      desc: 'Calorie-dense, easily digestible wholesome recipes for healthy mass',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
          <polyline points="17 6 23 6 23 12" />
        </svg>
      )
    }
  ];

  return (
    <main className="q-content-container">
      {/* Category Icon & Pill */}
      <div className="q-category-icon">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
        </svg>
      </div>

      <div className="q-eyebrow-pill">
        <span className="dot" />
        <span>BIOMETRIC ANALYSIS</span>
      </div>

      <h1 className="q-headline">Your Metabolic Baseline & BMI</h1>
      <p className="q-subheadline">
        Calculated from your height ({a.heightCm} cm) and weight ({a.weightKg} kg) to calibrate healthy caloric distribution.
      </p>

      <div className="q-bmi-container">
        {/* BMI Display Card */}
        <div className="q-bmi-display-card">
          <div className="q-bmi-score-row">
            <span className="q-bmi-number">{roundedBmi}</span>
            <span className={`q-bmi-badge ${category}`}>
              {categoryLabel}
            </span>
          </div>

          <p style={{ margin: 0, fontSize: '13px', color: 'var(--q-text-muted)' }}>
            Healthy baseline range: <strong>18.5 – 24.9 BMI</strong>
          </p>

          {/* Visual Gauge */}
          <div className="q-bmi-gauge-wrapper">
            <div className="q-bmi-gauge-track">
              <div
                className="q-bmi-marker"
                style={{ left: `${gaugePct}%` }}
                title={`Your BMI: ${roundedBmi}`}
              />
            </div>
            <div className="q-bmi-gauge-labels">
              <span>Underweight (&lt;18.5)</span>
              <span>Normal (18.5–24.9)</span>
              <span>Overweight (25–29.9)</span>
              <span>Obese (30+)</span>
            </div>
          </div>

          {/* Advice Box */}
          <div className="q-bmi-advice-box">
            <h4 className="q-bmi-advice-heading">{adviceHeading}</h4>
            <p className="q-bmi-advice-p">{adviceText}</p>
          </div>
        </div>

        {/* Goal Selection with AI Recommendation */}
        <div style={{ textAlign: 'left', width: '100%', marginTop: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
            <h3 style={{ fontFamily: 'Playfair Display, Georgia, serif', fontSize: '20px', margin: 0, color: 'var(--q-green)' }}>
              Select Your Target Goal
            </h3>
            <span style={{ fontSize: '12px', color: 'var(--q-text-muted)', fontWeight: 600 }}>
              Adjust anytime
            </span>
          </div>

          <div className="q-goals-container">
            {GOALS.map(g => {
              const isSelected = (a.goal || recommendedGoal) === g.k;
              const isRecommended = recommendedGoal === g.k;

              return (
                <div
                  key={g.k}
                  className={`q-goal-card ${isSelected ? 'active' : ''}`}
                  onClick={() => set('goal', g.k)}
                >
                  <div className="q-goal-card-left">
                    {isRecommended && (
                      <span className="q-goal-badge-rec">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                        </svg>
                        RECOMMENDED FOR YOU
                      </span>
                    )}
                    <h4 className="q-goal-title">{g.title}</h4>
                    <p className="q-goal-desc">{g.desc}</p>
                  </div>

                  <span className="q-opt-indicator">
                    {isSelected ? (
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    ) : (
                      <span className="q-opt-circle" />
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Trust reassurance */}
      <div className="q-micro-reassurance">
        <div className="q-micro-item">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          </svg>
          <span>Evidence-backed Mifflin-St Jeor formula</span>
        </div>
        <span>•</span>
        <div className="q-micro-item">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
          <span>Safe non-restrictive pacing</span>
        </div>
      </div>
    </main>
  );
}
