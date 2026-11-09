import React, { useState } from 'react';
import './Questionnaire.css';

export default function QuestionnaireStep({
  step,
  stepIndex,
  totalSteps,
  answers,
  onChange,
  error
}) {
  const [heightUnit, setHeightUnit] = useState('metric'); // 'metric' or 'imperial'
  const [weightUnit, setWeightUnit] = useState('metric'); // 'metric' or 'imperial'

  const val = answers[step.k];

  // Helper conversions for Height
  const currentHeightCm = answers.heightCm || 175;
  const totalInches = Math.round(currentHeightCm / 2.54);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;

  // Helper conversions for Weight
  const currentWeightKg = answers.weightKg || 68;
  const currentWeightLbs = Math.round(currentWeightKg * 2.20462);

  // Helper to render icon for step
  const renderStepIcon = () => {
    switch (step.k) {
      case 'heightCm':
        return (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 6H3" />
            <path d="M7 12H3" />
            <path d="M17 12H3" />
            <path d="M12 18H3" />
            <path d="M21 18H3" />
          </svg>
        );
      case 'weightKg':
        return (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3v18" />
            <rect x="6" y="7" width="12" height="10" rx="2" />
            <circle cx="12" cy="12" r="2" />
          </svg>
        );
      case 'sleep':
        return (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
          </svg>
        );
      case 'water':
        return (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
          </svg>
        );
      case 'diet':
        return (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 20.94c1.88-1.55 6-6.17 6-11.94A6 6 0 0 0 6 9c0 5.77 4.12 10.39 6 11.94z" />
            <path d="M12 2v2" />
          </svg>
        );
      case 'exclusions':
        return (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          </svg>
        );
      default:
        return (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 6v6l4 2" />
          </svg>
        );
    }
  };

  return (
    <main className="q-content-container">
      {/* Category Icon & Pill */}
      <div className="q-category-icon">
        {renderStepIcon()}
      </div>

      <div className="q-eyebrow-pill">
        <span className="dot" />
        <span>{step.cat || 'YOUR PROFILE'}</span>
      </div>

      <h1 className="q-headline">{step.q}</h1>
      <p className="q-subheadline">{step.desc}</p>

      {/* ================= HEIGHT STEP (media_1792823397354_ab7cd3e0.png) ================= */}
      {step.k === 'heightCm' && (
        <>
          <div className="q-card" style={{ textAlign: 'center' }}>
            {/* Unit Toggle */}
            <div className="q-unit-toggle">
              <button
                type="button"
                className={`q-unit-btn ${heightUnit === 'metric' ? 'active' : ''}`}
                onClick={() => setHeightUnit('metric')}
              >
                Metric (cm)
              </button>
              <button
                type="button"
                className={`q-unit-btn ${heightUnit === 'imperial' ? 'active' : ''}`}
                onClick={() => setHeightUnit('imperial')}
              >
                Imperial (ft / in)
              </button>
            </div>

            {/* Big Value Display */}
            <div className="q-range-value" style={{ marginBottom: '6px' }}>
              {currentHeightCm} <small>cm</small>
            </div>
            <div className="q-range-subval">
              {feet} ft {inches} in
            </div>

            {/* Slider */}
            <input
              type="range"
              className="q-slider"
              min={130}
              max={220}
              value={currentHeightCm}
              onChange={e => onChange('heightCm', +e.target.value)}
            />

            <div className="q-slider-meta">
              <span>130 cm</span>
              <span style={{ letterSpacing: '0.1em' }}>DRAG TO ADJUST</span>
              <span>220 cm</span>
            </div>

            {/* Quick Chips */}
            <div className="q-chips-section">
              <span className="q-chips-title">FREQUENT SELECTIONS</span>
              <div className="q-quick-chips-row">
                {[160, 170, 175, 180, 185].map(h => (
                  <button
                    key={h}
                    type="button"
                    className={`q-quick-chip ${currentHeightCm === h ? 'active' : ''}`}
                    onClick={() => onChange('heightCm', h)}
                  >
                    {h} cm
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Sub Tip Banner */}
          <div className="q-tip-banner">
            <div className="q-tip-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="16" x2="12" y2="12" />
                <line x1="12" y1="8" x2="12.01" y2="8" />
              </svg>
            </div>
            <p className="q-tip-text">
              We utilize exact physical metrics along with planned physical routine to balance daily protein synthesis & macro allotments.
            </p>
          </div>
        </>
      )}

      {/* ================= WEIGHT STEP (media_1792823382964_040f5a89.png) ================= */}
      {step.k === 'weightKg' && (
        <>
          <div className="q-card" style={{ textAlign: 'center' }}>
            {/* Unit Toggle */}
            <div className="q-unit-toggle">
              <button
                type="button"
                className={`q-unit-btn ${weightUnit === 'metric' ? 'active' : ''}`}
                onClick={() => setWeightUnit('metric')}
              >
                kg
              </button>
              <button
                type="button"
                className={`q-unit-btn ${weightUnit === 'imperial' ? 'active' : ''}`}
                onClick={() => setWeightUnit('imperial')}
              >
                lbs
              </button>
            </div>

            {/* Big Value Display */}
            <div className="q-range-value" style={{ marginBottom: '6px' }}>
              {currentWeightKg} <small>kg</small>
            </div>
            <div className="q-range-subval">
              ≈ {currentWeightLbs} lbs
            </div>

            {/* Slider */}
            <input
              type="range"
              className="q-slider"
              min={40}
              max={140}
              value={currentWeightKg}
              onChange={e => onChange('weightKg', +e.target.value)}
            />

            <div className="q-slider-meta">
              <span>40 kg</span>
              <span>90 kg</span>
              <span>140 kg</span>
            </div>

            {/* Quick Chips */}
            <div className="q-chips-section">
              <div className="q-quick-chips-row">
                {[55, 62, 68, 75, 85].map(w => (
                  <button
                    key={w}
                    type="button"
                    className={`q-quick-chip ${currentWeightKg === w ? 'active' : ''}`}
                    onClick={() => onChange('weightKg', w)}
                  >
                    {w} kg
                  </button>
                ))}
              </div>
            </div>

            {/* Lock Note */}
            <div className="q-lock-note">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
              <span>Private and encrypted biometrics</span>
            </div>
          </div>

          {/* Dynamic Macro Ratio Banner */}
          <div className="q-macro-banner">
            <div className="q-macro-left">
              <div className="q-macro-icon-thumb">
                <div className="bar" style={{ width: '80%' }} />
                <div className="bar" style={{ width: '60%' }} />
                <div className="bar" style={{ width: '90%' }} />
              </div>
              <div>
                <h5 className="q-macro-title">DYNAMIC MACRO RATIO</h5>
                <p className="q-macro-desc">Calibrated automatically for cellular lean mass maintenance</p>
              </div>
            </div>
            <span className="q-macro-badge">1.8g / kg target</span>
          </div>
        </>
      )}

      {/* ================= SLEEP STEP (media_1792823327105_9c636f52.png) ================= */}
      {step.k === 'sleep' && (
        <div className="q-card">
          <div className="q-circadian-header">
            <div className="q-circadian-title">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="5" />
                <line x1="12" y1="1" x2="12" y2="3" />
                <line x1="12" y1="21" x2="12" y2="23" />
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                <line x1="1" y1="12" x2="3" y2="12" />
                <line x1="21" y1="12" x2="23" y2="12" />
              </svg>
              <span>CIRCADIAN PROFILE</span>
            </div>
            <span className="q-circadian-stat">
              <strong>32%</strong> metabolic impact
            </span>
          </div>

          <div className="q-grid-options">
            {[
              { k: 'under-6', title: 'Under 6 hrs', desc: 'Restless or irregular night schedule' },
              { k: '6-7', title: '6 – 7 hours', desc: 'Slightly light or fragmented rest' },
              { k: '7-8', title: '7 – 8 hours', desc: 'Optimal restorative sleep cycle', isIdeal: true },
              { k: '8+', title: '8+ hours', desc: 'Deep, extended nocturnal recovery' }
            ].map(opt => {
              const active = (answers.sleep || '7-8') === opt.k;
              return (
                <div
                  key={opt.k}
                  className={`q-grid-card ${active ? 'active' : ''}`}
                  onClick={() => onChange('sleep', opt.k)}
                >
                  <div className="q-grid-card-top">
                    <span className="q-grid-card-title">{opt.title}</span>
                    <span className="q-opt-indicator">
                      {active ? (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      ) : (
                        <span className="q-opt-circle" />
                      )}
                    </span>
                  </div>
                  <p className="q-grid-card-desc">{opt.desc}</p>
                  {opt.isIdeal && <span className="q-grid-card-badge">IDEAL</span>}
                </div>
              );
            })}
          </div>

          {/* Circadian Alignment Tip */}
          <div className="q-subcard-tip">
            <div className="q-subcard-content">
              <div className="q-subcard-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17 18a5 5 0 0 0-10 0" />
                  <line x1="12" y1="2" x2="12" y2="9" />
                  <line x1="4.22" y1="10.22" x2="5.64" y2="11.64" />
                  <line x1="1" y1="18" x2="3" y2="18" />
                  <line x1="21" y1="18" x2="23" y2="18" />
                  <line x1="18.36" y1="11.64" x2="19.78" y2="10.22" />
                  <line x1="23" y1="22" x2="1" y2="22" />
                </svg>
              </div>
              <div>
                <h5 className="q-subcard-title">Circadian Alignment Tip</h5>
                <p className="q-subcard-desc">
                  We pace evening carbohydrates to promote slow melatonin synthesis.
                </p>
              </div>
            </div>

            {/* Waveform Graphic */}
            <svg className="q-circadian-waveform" viewBox="0 0 70 30" fill="none">
              <path d="M 2 20 Q 35 2 68 20" stroke="#7A8B80" strokeWidth="2" fill="none" />
              <circle cx="35" cy="11" r="3.5" fill="#9C3F22" />
            </svg>
          </div>
        </div>
      )}

      {/* ================= WATER STEP (media_1792823345785_c2d084b4.png) ================= */}
      {step.k === 'water' && (
        <div className="q-card">
          <div className="q-grid-options">
            {[
              { k: '<1.5', tier: 'TIER 01', title: '< 1.5 Liters', desc: 'Under 4–5 glasses per day' },
              { k: '1.5-2.0', tier: 'TIER 02', title: '1.5 – 2.0 Liters', desc: 'Around 6–8 glasses per day' },
              { k: '2.0-3.0', tier: 'OPTIMAL', title: '2.0 – 3.0 Liters', desc: 'Healthy active baseline (~8–12)', isOptimal: true },
              { k: '3.0+', tier: 'TIER 04', title: '3.0+ Liters', desc: 'High hydration athlete level' }
            ].map(opt => {
              const active = (answers.water || '2.0-3.0') === opt.k;
              return (
                <div
                  key={opt.k}
                  className={`q-grid-card ${active ? 'active' : ''}`}
                  onClick={() => onChange('water', opt.k)}
                >
                  <div className="q-grid-card-top">
                    <span className={`q-grid-card-tag ${opt.isOptimal ? 'optimal' : ''}`}>{opt.tier}</span>
                    <span className="q-opt-indicator">
                      {active ? (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      ) : (
                        <span className="q-opt-circle" />
                      )}
                    </span>
                  </div>
                  <h4 className="q-grid-card-title">{opt.title}</h4>
                  <p className="q-grid-card-desc">{opt.desc}</p>
                </div>
              );
            })}
          </div>

          {/* Herbal Teas Tip */}
          <div className="q-subcard-tip">
            <div className="q-subcard-content">
              <div className="q-subcard-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 8h1a4 4 0 0 1 0 8h-1" />
                  <path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z" />
                  <line x1="6" y1="1" x2="6" y2="4" />
                  <line x1="10" y1="1" x2="10" y2="4" />
                  <line x1="14" y1="1" x2="14" y2="4" />
                </svg>
              </div>
              <div>
                <h5 className="q-subcard-title">Herbal teas & infusions count</h5>
                <p className="q-subcard-desc">
                  Mineral broths, decaf herbal blends, and citrus water qualify.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= STANDARD OPTIONS (Age, Sex, Activity, Diet) ================= */}
      {step.o && (
        <div className="q-card">
          {step.o.map(([v, l]) => {
            const selected = val === v;
            return (
              <button
                key={v}
                type="button"
                className={`q-opt-btn ${selected ? 'active' : ''}`}
                onClick={() => onChange(step.k, v)}
              >
                <span>{l}</span>
                <span className="q-opt-indicator">
                  {selected ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  ) : (
                    <span className="q-opt-circle" />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* ================= ALLERGIES & EXCLUSIONS ================= */}
      {step.m && (
        <div className="q-card">
          <div className="q-chips-grid">
            {step.m.map(v => {
              const on = (answers.exclusions || []).includes(v);
              return (
                <button
                  key={v}
                  type="button"
                  className={`q-chip-btn ${on ? 'active' : ''}`}
                  onClick={() =>
                    onChange(
                      'exclusions',
                      on
                        ? answers.exclusions.filter(x => x !== v)
                        : [...(answers.exclusions || []), v]
                    )
                  }
                >
                  <span>{on ? '✓' : '+'}</span>
                  <span>{v.charAt(0).toUpperCase() + v.slice(1)}</span>
                </button>
              );
            })}
          </div>
          <p className="q-helper-text">
            No allergies? Just continue. Dishes are filtered by name keywords — always check labels.
          </p>
        </div>
      )}

      {error && <p className="q-error-msg">{error}</p>}

      {/* Micro Reassurance Footnote */}
      <div className="q-micro-reassurance">
        <div className="q-micro-item">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
          <span>Strictly confidential</span>
        </div>
        <span>•</span>
        <div className="q-micro-item">
          <span>Step {stepIndex + 1} of {totalSteps}</span>
        </div>
        <span>•</span>
        <div className="q-micro-item">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
          <span>Calibrated in real-time</span>
        </div>
      </div>
    </main>
  );
}
