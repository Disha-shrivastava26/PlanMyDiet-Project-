import React from 'react';
import './Questionnaire.css';

export default function QuestionnaireNav({
  currentStep = 0,
  totalSteps = 8,
  onBack,
  onHome
}) {
  const progressPct = Math.min(100, Math.round(((currentStep + 1) / totalSteps) * 100));

  return (
    <header className="q-navbar">
      <div className="q-navbar-inner">
        {/* Left: Back button & Logo */}
        <div className="q-nav-left">
          <button className="q-back-btn" onClick={onBack} title="Back" aria-label="Go back">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
          </button>

          <div className="q-brand-logo" onClick={onHome} title="PlanMyDiet Home">
            <div className="q-brand-icon">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 20A7 7 0 0 1 4 13c0-4 3.5-7.5 7-10 3.5 2.5 7 6 7 10a7 7 0 0 1-7 7z" />
                <path d="M11 10v10" />
              </svg>
            </div>
            <span className="q-brand-text">PlanMyDiet</span>
          </div>
        </div>

        {/* Center: Dynamic Question Progress Bar */}
        <div className="q-nav-center">
          <div className="q-progress-track">
            <div
              className="q-progress-fill"
              style={{ width: `${progressPct}%` }}
              role="progressbar"
              aria-valuenow={progressPct}
              aria-valuemin="0"
              aria-valuemax="100"
            />
          </div>
        </div>

        {/* Right: Completed Question Tracking & Avatar */}
        <div className="q-nav-right">
          <span className="q-counter-text">
            {currentStep + 1} / {totalSteps}
          </span>
          <button className="q-profile-avatar" title="Guest Profile" aria-label="Profile">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
            </svg>
          </button>
        </div>
      </div>
    </header>
  );
}
