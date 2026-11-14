import React, { useState, useEffect } from 'react';
import './Questionnaire.css';

export default function PlanReadyLoadingPage({ busy, onProceed, onBack, onHome, exclusions = [] }) {
  const [progress, setProgress] = useState(35);
  const [statusIdx, setStatusIdx] = useState(0);

  const allergyText = exclusions.length
    ? `Verifying 0% ${exclusions.join(' & ')} across all recipe variations...`
    : 'Verifying 0% allergen exposure across all recipe variations...';

  const STATUS_MESSAGES = [
    allergyText,
    'Calibrating daily protein density and caloric deficit/surplus...',
    'Curating 21 balanced breakfast, lunch, and dinner recipes...',
    'Organizing pantry-ready weekly grocery checklist...'
  ];

  // Animate progress up to 100%
  useEffect(() => {
    if (busy) {
      const timer = setInterval(() => {
        setProgress(p => {
          if (p >= 92) return p;
          return p + Math.floor(Math.random() * 8) + 4;
        });
        setStatusIdx(s => (s + 1) % STATUS_MESSAGES.length);
      }, 700);
      return () => clearInterval(timer);
    } else {
      setProgress(100);
    }
  }, [busy, STATUS_MESSAGES.length]);

  const isReady = !busy && progress === 100;

  return (
    <div className="q-ready-wrapper">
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

      {/* Main Content matching media_1792823307355_a71669f1.png */}
      <main className="q-ready-content">
        {/* Hero Leaf Emblem with Sparkle */}
        <div className="q-ready-hero-icon">
          <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M11 20A7 7 0 0 1 4 13c0-4 3.5-7.5 7-10 3.5 2.5 7 6 7 10a7 7 0 0 1-7 7z" />
            <path d="M11 10v10" />
          </svg>
          <div className="q-ready-sparkle">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z" />
            </svg>
          </div>
        </div>

        {/* Eyebrow Pill */}
        <div className="q-eyebrow-pill">
          <span className="dot" />
          <span>{isReady ? 'YOUR PLAN IS READY' : 'CALIBRATING YOUR PLAN'}</span>
        </div>

        {/* Headline & Subtitle */}
        <h1 className="q-headline" style={{ fontSize: '34px', marginBottom: '8px' }}>
          {isReady ? 'Your 7-Day Meal Plan is Ready' : 'Personalizing Your 7-Day Protocol'}
        </h1>
        <p className="q-subheadline" style={{ maxWidth: '520px', marginBottom: '24px' }}>
          We've created a personalized meal plan tailored to your body, goals, and food preferences.
        </p>

        {/* Plan Creation Progress Box */}
        <div className="q-creation-box">
          <div className="q-creation-head">
            <div className="q-creation-title">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
                <path d="M2 12h20" />
              </svg>
              <span>Plan Creation</span>
            </div>
            <span className="q-creation-pct">{progress}%</span>
          </div>

          <div className="q-creation-track">
            <div className="q-creation-fill" style={{ width: `${progress}%` }} />
          </div>

          <div className="q-creation-msg">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 14 14" />
            </svg>
            <span>{isReady ? 'All 21 meals verified and locked in.' : STATUS_MESSAGES[statusIdx]}</span>
          </div>
        </div>

        {/* Checklist Card: HOW YOUR PLAN WAS CREATED */}
        <div className="q-checklist-card">
          <h4 className="q-checklist-card-title">HOW YOUR PLAN WAS CREATED</h4>

          <div className="q-check-row">
            <div className="q-check-left">
              <div className="q-check-circle">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <span className="q-check-text">Understanding your preferences</span>
            </div>
            <span className="q-check-pill">Preferences and goals saved</span>
          </div>

          <div className="q-check-row">
            <div className="q-check-left">
              <div className="q-check-circle">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <span className="q-check-text">Matching meals to your goals</span>
            </div>
            <span className="q-check-pill">Calories and nutrients balanced</span>
          </div>

          <div className="q-check-row">
            <div className="q-check-left">
              <div className="q-check-circle">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <span className="q-check-text">Building your 7-day plan</span>
            </div>
            <span className="q-check-pill">21 easy, balanced meals</span>
          </div>

          <div className="q-check-row">
            <div className="q-check-left">
              <div className="q-check-circle">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <span className="q-check-text">Preparing your grocery list</span>
            </div>
            <span className="q-check-pill">Simple, organized shopping list</span>
          </div>
        </div>

        {/* Welcome Card & Action Button */}
        <div className="q-ready-cta-card">
          <h2 className="q-ready-cta-title">Welcome to your personalized meal plan</h2>
          <div className="q-ready-cta-pill">
            21 balanced meals · Allergy-safe · Easy grocery list included
          </div>
          <button
            className="q-ready-cta-btn"
            disabled={!isReady}
            onClick={onProceed}
          >
            <span>{isReady ? 'View Your 7-Day Plan' : 'Finalizing Your Plan…'}</span>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="5" y1="12" x2="19" y2="12" />
              <polyline points="12 5 19 12 12 19" />
            </svg>
          </button>
        </div>
      </main>

      {/* Footer */}
      <footer className="q-ready-footer">
        <span>© 2024 PlanMyDiet Inc.</span>
        <div className="q-ready-footer-links">
          <span>Privacy</span>
          <span>Terms</span>
          <span>Disclaimer</span>
        </div>
      </footer>
    </div>
  );
}
