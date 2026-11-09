import React, { useState } from 'react';
import './LandingPage.css';

export default function LandingPage({ onStart }) {
  // Interactive state for habit tracker mock
  const [loggedMeals, setLoggedMeals] = useState([true, true, true]);

  const toggleMeal = (idx) => {
    setLoggedMeals((prev) => {
      const next = [...prev];
      next[idx] = !next[idx];
      return next;
    });
  };

  const loggedCount = loggedMeals.filter(Boolean).length;

  const scrollToSection = (e, id) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="landing-page">
      {/* 0. TOP NAVIGATION BAR */}
      <header className="landing-header">
        <div className="landing-container header-inner">
          {/* Brand Logo */}
          <div className="header-brand" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            <div className="brand-logo-mark">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 20A7 7 0 0 1 4 13c0-4 3.5-7.5 7-10 3.5 2.5 7 6 7 10a7 7 0 0 1-7 7z" />
                <path d="M11 10v10" />
              </svg>
            </div>
            <span className="brand-logo-text">PlanMyDiet</span>
          </div>

          {/* Navigation Links */}
          <nav className="header-nav">
            <a href="#how-it-works" className="nav-link" onClick={(e) => scrollToSection(e, 'how-it-works')}>
              How It Works
            </a>
            <a href="#routine-tracker" className="nav-link" onClick={(e) => scrollToSection(e, 'routine-tracker')}>
              Habit Tracker
            </a>
            <a href="#cta-banner" className="nav-link" onClick={(e) => scrollToSection(e, 'cta-banner')}>
              7-Day Plan
            </a>
          </nav>

          {/* Right Actions */}
          <div className="header-actions">
            <button className="btn-nav-primary" onClick={onStart}>
              Build my plan →
            </button>
            <button className="btn-nav-profile" onClick={onStart} title="Your Profile" aria-label="Profile">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* 1. HERO SECTION */}
      <section className="hero-section">
        <div className="landing-container">
          <div className="hero-grid">
            {/* Left Column: Copy & Actions */}
            <div className="hero-content">
              <div className="lp-eyebrow-pill">
                <span className="dot" />
                MINDFUL HABITS FOR CAMPUS &amp; STUDY LIFE
              </div>

              <h1 className="hero-headline">
                Eat well.
                <span className="italic-accent">Think less.</span>
                <span className="hero-subheadline">Your week, thoughtfully planned.</span>
              </h1>

              <p className="hero-desc">
                The single effortless system for students living away from home. Nourishing, wholesome meals on a student budget—banishing daily decision fatigue so you never have to stress about what to eat next.
              </p>

              <div className="hero-cta-group">
                <button className="btn-primary-dark" onClick={onStart}>
                  Build my plan →
                </button>
                <a href="#how-it-works" className="btn-secondary-sand" onClick={(e) => scrollToSection(e, 'how-it-works')}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <polygon points="10 8 16 12 10 16" fill="currentColor" stroke="none" />
                  </svg>
                  See how it works
                </a>
              </div>

              <div className="hero-social-proof">
                <div className="avatar-stack">
                  <div className="avatar-circle ev">EV</div>
                  <div className="avatar-circle mk">MK</div>
                  <div className="avatar-circle tl">TL</div>
                </div>
                <span className="social-proof-text">Over 850+ unique student recipes</span>
              </div>
            </div>

            {/* Right Column: Hero Visual Spread */}
            <div className="hero-visual-wrapper">
              <div className="hero-visual-card">
                <img
                  src="/hero-food.png"
                  alt="Nourishing Indian meal prep dishes"
                  className="hero-bg-img"
                />

                {/* Top-Left Floating Badge */}
                <div className="hero-floating-badge">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#E26838" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 2a10 10 0 0 1 10 10c0 5.5-4.5 10-10 10S2 17.5 2 12A10 10 0 0 1 12 2z" />
                    <path d="M12 6v6l4 2" />
                  </svg>
                  <span>7-days meal Prep series</span>
                </div>

                {/* Bottom-Left Floating Blueprint Card */}
                <div className="hero-blueprint-card">
                  <span className="blueprint-eyebrow">TODAY'S BLUEPRINT</span>
                  <div className="blueprint-title-row">
                    <h4 className="blueprint-title">Monday · Nourish &amp; Ground</h4>
                    <span className="blueprint-status-dot" />
                  </div>
                  <div className="blueprint-stats-row">
                    <span className="blueprint-stat">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#E26838" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
                      </svg>
                      1,820 kcal
                    </span>
                    <span className="blueprint-stat">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#2E6B47" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
                        <polyline points="17 6 23 6 23 12" />
                      </svg>
                      72g protein
                    </span>
                    <span className="blueprint-tag">Optimal</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. INFINITE MARQUEE / TICKER STRIP */}
      <div className="ticker-strip" aria-label="Feature highlights">
        <div className="ticker-track">
          <span className="ticker-item">10-Minute <em>Dorm &amp; Campus Meals</em></span>
          <span className="ticker-separator">✦</span>
          <span className="ticker-item">Budget-Friendly <em>Grocery Staples</em></span>
          <span className="ticker-separator">✦</span>
          <span className="ticker-item">Sustained Brain Fuel for Study Sessions</span>
          <span className="ticker-separator">✦</span>
          <span className="ticker-item">Zero-Hassle <em>One-Pot Batch Cooking</em></span>
          <span className="ticker-separator">✦</span>
          <span className="ticker-item">Late-Night Library Snacks &amp; Quick Bites</span>
          <span className="ticker-separator">✦</span>
          {/* Duplicate track for seamless infinite scroll */}
          <span className="ticker-item">10-Minute <em>Dorm &amp; Campus Meals</em></span>
          <span className="ticker-separator">✦</span>
          <span className="ticker-item">Budget-Friendly <em>Grocery Staples</em></span>
          <span className="ticker-separator">✦</span>
          <span className="ticker-item">Sustained Brain Fuel for Study Sessions</span>
          <span className="ticker-separator">✦</span>
          <span className="ticker-item">Zero-Hassle <em>One-Pot Batch Cooking</em></span>
          <span className="ticker-separator">✦</span>
          <span className="ticker-item">Late-Night Library Snacks &amp; Quick Bites</span>
          <span className="ticker-separator">✦</span>
        </div>
      </div>

      {/* 3. SECTION 2: HOW IT WORKS — 3 SIMPLE STEPS */}
      <section className="how-it-works-section" id="how-it-works">
        <div className="landing-container">
          <div className="section-header">
            <span className="lp-eyebrow-label">HOW IT WORKS — 3 SIMPLE STEPS</span>
            <h2 className="section-title">From quick questionnaire to your 7-day plan.</h2>
            <p className="section-desc">
              Three effortless steps designed for students and busy lives—turn your culinary preferences into a balanced, ready-to-cook weekly rhythm.
            </p>
          </div>

          <div className="steps-cards-grid">
            {/* Step 1 */}
            <div className="step-card">
              <div className="step-card-header">
                <span className="step-number-label">01 / QUESTIONNAIRE</span>
                <div className="step-icon-circle">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="4" y1="6" x2="20" y2="6" />
                    <line x1="4" y1="12" x2="14" y2="12" />
                    <line x1="4" y1="18" x2="18" y2="18" />
                  </svg>
                </div>
              </div>
              <div className="step-card-body">
                <h3>Mindful Intake</h3>
                <p>
                  Take 2 minutes to share your dietary goals, campus schedule, favorite ingredients, and dorm kitchen constraints.
                </p>
              </div>
              <div className="step-card-footer">
                <div className="step-pill-tag">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                  </svg>
                  <span>2-min quick survey · No calorie counting</span>
                </div>
              </div>
            </div>

            {/* Step 1 to 2 Arrow */}
            <div className="step-connector-cell">
              <div className="step-arrow-circle">→</div>
            </div>

            {/* Step 2 */}
            <div className="step-card">
              <div className="step-card-header">
                <span className="step-number-label">02 / AI PERSONALIZED PREP</span>
                <div className="step-icon-circle">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
                  </svg>
                </div>
              </div>
              <div className="step-card-body">
                <h3>Smart Kitchen Intelligence</h3>
                <p>
                  Our AI balances macro targets, aligns overlapping grocery ingredients, and plans 15-minute dynamic recipes to eliminate food waste.
                </p>
              </div>
              <div className="step-card-footer">
                <div className="step-pill-tag">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
                  </svg>
                  <span>Batch cook smart · Zero waste overlap</span>
                </div>
              </div>
            </div>

            {/* Step 2 to 3 Arrow */}
            <div className="step-connector-cell">
              <div className="step-arrow-circle">→</div>
            </div>

            {/* Step 3 (Warm Peach Tint) */}
            <div className="step-card peach">
              <div className="step-card-header">
                <span className="step-number-label">03 / PLAN READY</span>
                <div className="step-icon-circle">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                    <polyline points="22 4 12 14.01 9 11.01" />
                  </svg>
                </div>
              </div>
              <div className="step-card-body">
                <h3>Goal-Targeted Week Ready</h3>
                <p>
                  Your bespoke 7-day meal plan and organized grocery basket unlock instantly, ready for study sessions and nourishing dinners.
                </p>
              </div>
              <div className="step-card-footer">
                <div className="step-pill-tag">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                  </svg>
                  <span>7 Days curated · 1-click swap ready</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. SECTION 3: STUDENT ROUTINE & HABIT TRACKER */}
      <section className="tracker-section" id="routine-tracker">
        <div className="landing-container">
          <div className="tracker-header-row">
            <div>
              <span className="lp-eyebrow-label">STUDENT ROUTINE &amp; HABIT TRACKER</span>
              <h2 className="section-title">Track every bite. Build momentum you won't want to break.</h2>
              <p className="section-desc">
                Log meals in seconds with one-tap tracking — from morning dorm prep to packed library lunches and quick evening skillet dinners, seamlessly mapped to student hectic schedules and daily macro goals.
              </p>
            </div>

            <div className="streak-pill-badge">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
              </svg>
              <span>14-Day Streak · $68 Weekly Saved · 100% Cooked at Home</span>
            </div>
          </div>

          {/* Interactive Preview Container */}
          <div className="tracker-preview-box">
            {/* Box Header */}
            <div className="tracker-box-header">
              <div className="tracker-header-left">
                <span className="day-badge-black">Day 01</span>
                <h4 className="day-theme-title">Monday · Clean Study Day</h4>
              </div>
              <div className="tracker-header-right">
                <span className="logged-count-badge">✓ {loggedCount} of 3 Logged</span>
                <span className="tracker-day-totals">1,800 kcal · 76g P</span>
              </div>
            </div>

            {/* Streak Alert Strip */}
            <div className="streak-alert-banner">
              <div className="streak-alert-left">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
                <span>Streak locked in: No spring break to $18 cold delivery</span>
              </div>
              <span className="streak-alert-tag">ROUTINE BUILT</span>
            </div>

            {/* 3 Meal Rows */}
            <div className="meal-rows-list">
              {/* Row 1 */}
              <div className="meal-row-card">
                <div className="meal-row-left">
                  <button
                    className="meal-check-btn"
                    onClick={() => toggleMeal(0)}
                    style={{ opacity: loggedMeals[0] ? 1 : 0.4 }}
                    title="Toggle logged state"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </button>

                  <div className="meal-brand-icon" title="PlanMyDiet Nourishment">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M11 20A7 7 0 0 1 4 13c0-4 3.5-7.5 7-10 3.5 2.5 7 6 7 10a7 7 0 0 1-7 7z" />
                      <path d="M11 10v10" />
                    </svg>
                  </div>

                  <div className="meal-info">
                    <div className="meal-meta">
                      <span className="meal-time-tag">08:30 · 8-MIN DORM PREP</span>
                      <span className="meal-status-text">Tracked &amp; Fueled</span>
                    </div>
                    <div className="meal-name">Masala Oats &amp; Spiced Moong Sprouts</div>
                  </div>
                </div>

                <div className="meal-row-right">
                  <span className="meal-kcal-badge">380 kcal</span>
                  <span className="meal-protein-badge">16g protein</span>
                </div>
              </div>

              {/* Row 2 */}
              <div className="meal-row-card">
                <div className="meal-row-left">
                  <button
                    className="meal-check-btn"
                    onClick={() => toggleMeal(1)}
                    style={{ opacity: loggedMeals[1] ? 1 : 0.4 }}
                    title="Toggle logged state"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </button>

                  <div className="meal-brand-icon" title="PlanMyDiet Nourishment">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M11 20A7 7 0 0 1 4 13c0-4 3.5-7.5 7-10 3.5 2.5 7 6 7 10a7 7 0 0 1-7 7z" />
                      <path d="M11 10v10" />
                    </svg>
                  </div>

                  <div className="meal-info">
                    <div className="meal-meta">
                      <span className="meal-time-tag">13:00 · PACK TO CAMPUS</span>
                      <span className="meal-status-text">Tracked &amp; Fueled</span>
                    </div>
                    <div className="meal-name">Spinach Dal Khichdi &amp; Mint Raita</div>
                  </div>
                </div>

                <div className="meal-row-right">
                  <span className="meal-kcal-badge">610 kcal</span>
                  <span className="meal-protein-badge">26g protein</span>
                </div>
              </div>

              {/* Row 3 */}
              <div className="meal-row-card">
                <div className="meal-row-left">
                  <button
                    className="meal-check-btn"
                    onClick={() => toggleMeal(2)}
                    style={{ opacity: loggedMeals[2] ? 1 : 0.4 }}
                    title="Toggle logged state"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </button>

                  <div className="meal-brand-icon" title="PlanMyDiet Nourishment">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M11 20A7 7 0 0 1 4 13c0-4 3.5-7.5 7-10 3.5 2.5 7 6 7 10a7 7 0 0 1-7 7z" />
                      <path d="M11 10v10" />
                    </svg>
                  </div>

                  <div className="meal-info">
                    <div className="meal-meta">
                      <span className="meal-time-tag">19:30 · 15-MIN SKILLET</span>
                      <span className="meal-status-text">Tracked &amp; Fueled</span>
                    </div>
                    <div className="meal-name">One-Pot Tawa Paneer &amp; Warm Phulkas</div>
                  </div>
                </div>

                <div className="meal-row-right">
                  <span className="meal-kcal-badge">810 kcal</span>
                  <span className="meal-protein-badge">34g protein</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. SECTION 4: DEEP FOREST GREEN CTA BANNER */}
      <section className="cta-banner-section" id="cta-banner">
        <div className="landing-container">
          <div className="dark-cta-card">
            <span className="cta-eyebrow-pill">SEASONAL SPRING RELEASE</span>
            <h2 className="cta-heading">You can also start eating as mindful as student</h2>
            <p className="cta-subtext">
              Take 3 mindful minutes to map your dietary preferences, favorite flavors, and kitchen rhythm. We'll compose your first week instantly.
            </p>

            <div className="cta-action-row">
              <button className="btn-white-pill" onClick={onStart}>
                Generate my 7-day plan →
              </button>
              <span className="cta-reassurance">No subscription required to preview your week.</span>
            </div>

            <div className="cta-features-row">
              <div className="cta-feature-item">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
                <span>Personalized macros</span>
              </div>
              <div className="cta-feature-item">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
                <span>Exportable shopping lists</span>
              </div>
              <div className="cta-feature-item">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
                <span>Swap any dish with one click</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. FOOTER PORTION */}
      <footer className="landing-footer">
        <div className="landing-container footer-inner">
          <div className="footer-top-row">
            <div className="footer-brand-col">
              <div className="footer-brand" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
                <div className="brand-logo-mark">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M11 20A7 7 0 0 1 4 13c0-4 3.5-7.5 7-10 3.5 2.5 7 6 7 10a7 7 0 0 1-7 7z" />
                    <path d="M11 10v10" />
                  </svg>
                </div>
                <span className="brand-logo-text">PlanMyDiet</span>
              </div>
              <p className="footer-tagline">
                Mindful nutrition and automated meal planning tailored for campus, dorm, and busy student rhythms.
              </p>
            </div>

            <div className="footer-links-grid">
              <div className="footer-nav-col">
                <span className="footer-col-title">Navigation</span>
                <a href="#how-it-works" onClick={(e) => scrollToSection(e, 'how-it-works')}>How It Works</a>
                <a href="#routine-tracker" onClick={(e) => scrollToSection(e, 'routine-tracker')}>Habit Tracker</a>
                <a href="#cta-banner" onClick={(e) => scrollToSection(e, 'cta-banner')}>7-Day Plan</a>
              </div>

              <div className="footer-nav-col">
                <span className="footer-col-title">Core Principles</span>
                <span className="footer-col-item">Mindful Nutrition</span>
                <span className="footer-col-item">Zero-Waste Batches</span>
                <span className="footer-col-item">Student Budget</span>
              </div>

              <div className="footer-nav-col">
                <span className="footer-col-title">Get Started</span>
                <button className="footer-btn-link" onClick={onStart}>
                  Build My Plan →
                </button>
                <button className="footer-btn-link" onClick={onStart}>
                  Take 2-Min Quiz
                </button>
              </div>
            </div>
          </div>

          <div className="footer-bottom-bar">
            <span className="footer-copyright">
              © 2024 PlanMyDiet Inc. Mindful Nutrition Journal. Crafted with culinary intention.
            </span>
            <div className="footer-legal-links">
              <span>Privacy</span>
              <span>Terms</span>
              <span>Disclaimer</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
