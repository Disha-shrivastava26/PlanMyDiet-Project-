import React, { useState, useRef, useEffect } from 'react';
import { aggregateGroceryIngredients } from './groceryUtils';
import { generateGroceryPDF } from './services/groceryExportService';
import { shareGroceryList } from './services/groceryShareService';
import './GroceryListPage.css';

export default function GroceryListPage({
  addedMeals = [],
  servings = 1,
  onServingsChange,
  checkedItems = {},
  onToggleChecked,
  onRemoveMeal,
  onClearGrocery,
  onBack,
  weekNumber = 1
}) {
  const { items, byCategory, totalItemsCount, sourceMealsList } =
    aggregateGroceryIngredients(addedMeals, servings);

  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [actionNotice, setActionNotice] = useState(null);
  const noticeTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    };
  }, []);

  const showNotice = (text, type = 'success') => {
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    setActionNotice({ text, type });
    noticeTimerRef.current = setTimeout(() => {
      setActionNotice(null);
    }, 4500);
  };

  const checkedCount = items.filter((it) => checkedItems[it.key]).length;
  const progressPct =
    totalItemsCount > 0 ? Math.round((checkedCount / totalItemsCount) * 100) : 0;

  const handleDecrement = () => {
    if (servings > 1 && onServingsChange) {
      onServingsChange(servings - 1);
    }
  };

  const handleIncrement = () => {
    if (servings < 12 && onServingsChange) {
      onServingsChange(servings + 1);
    }
  };

  const handleDownloadPDF = async () => {
    if (isGeneratingPDF) return;
    if (totalItemsCount === 0) {
      showNotice('Your grocery list is empty. Add meals first before downloading a PDF.', 'info');
      return;
    }

    setIsGeneratingPDF(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 60));
      const res = generateGroceryPDF({
        items,
        byCategory,
        servings,
        checkedItems,
        weekNumber
      });
      if (res.ok) {
        showNotice('Grocery list PDF downloaded.', 'success');
      } else {
        showNotice(res.message || 'Unable to generate PDF.', 'info');
      }
    } catch (err) {
      showNotice('Could not generate PDF in this browser.', 'error');
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const handleShare = async () => {
    if (isSharing) return;
    if (totalItemsCount === 0) {
      showNotice('Your grocery list is empty. Add meals first before sharing.', 'info');
      return;
    }

    setIsSharing(true);
    try {
      const res = await shareGroceryList({
        items,
        byCategory,
        servings,
        weekNumber
      });
      if (res.ok) {
        showNotice(res.message, 'success');
      } else if (res.reason === 'cancelled') {
        // User cancelled sharing cleanly — do not show an error
      } else if (res.message) {
        showNotice(res.message, 'info');
      }
    } catch (err) {
      showNotice('Unable to share grocery list right now.', 'error');
    } finally {
      setIsSharing(false);
    }
  };

  return (
    <div className="gl-wrapper">
      <div className="gl-container">
        {/* Top Navigation */}
        <div className="gl-nav-row">
          <button className="gl-back-btn" onClick={onBack} title="Return to Meal Dashboard">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
            <span>Back to Dashboard</span>
          </button>

          {addedMeals.length > 0 && onClearGrocery && (
            <button className="gl-clear-btn" onClick={onClearGrocery} title="Remove all items from grocery list">
              Clear All Items
            </button>
          )}
        </div>

        {/* Page Header */}
        <div className="gl-header-section">
          <div className="gl-header-top">
            <div className="gl-header-text">
              <span className="gl-eyebrow">SHOPPING ASSISTANT · PANTRY READY</span>
              <h1 className="gl-title">Grocery List</h1>
              <p className="gl-subtitle">Adjust quantities for your meals.</p>
            </div>

            <div className="gl-header-actions">
              <button
                type="button"
                className="gl-action-btn gl-action-btn-pdf"
                onClick={handleDownloadPDF}
                disabled={isGeneratingPDF}
                aria-label="Download grocery list as PDF"
                title={totalItemsCount === 0 ? 'Add meals first to download PDF' : 'Download grocery list as PDF'}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
                <span>{isGeneratingPDF ? 'Generating PDF…' : 'Download PDF'}</span>
              </button>

              <button
                type="button"
                className="gl-action-btn gl-action-btn-share"
                onClick={handleShare}
                disabled={isSharing}
                aria-label="Share grocery list"
                title={totalItemsCount === 0 ? 'Add meals first to share list' : 'Share grocery list'}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="18" cy="5" r="3" />
                  <circle cx="6" cy="12" r="3" />
                  <circle cx="18" cy="19" r="3" />
                  <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                  <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                </svg>
                <span>{isSharing ? 'Sharing…' : 'Share'}</span>
              </button>
            </div>
          </div>

          {actionNotice && (
            <div className={`gl-action-notice ${actionNotice.type}`} role="status" aria-live="polite">
              <span>{actionNotice.text}</span>
            </div>
          )}
        </div>

        {/* EMPTY STATE */}
        {addedMeals.length === 0 ? (
          <div className="gl-empty-card">
            <div className="gl-empty-icon-wrap">
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <path d="M16 10a4 4 0 0 1-8 0" />
              </svg>
            </div>

            <h2 className="gl-empty-heading">Your grocery list is waiting.</h2>
            <p className="gl-empty-desc">
              Add ingredients from your planned meals, and we'll organize everything you need.
            </p>

            <button className="gl-empty-action-btn" onClick={onBack}>
              <span>Explore meals</span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </button>
          </div>
        ) : (
          /* POPULATED STATE */
          <div className="gl-content-layout">
            {/* 1. SERVING CONTROLS CARD */}
            <div className="gl-serving-card">
              <div className="gl-serving-header">
                <span className="gl-serving-label">Number of servings</span>
                <span className="gl-serving-hint">Ingredient quantities update automatically.</span>
              </div>

              <div className="gl-serving-stepper">
                <button
                  className="gl-stepper-btn"
                  onClick={handleDecrement}
                  disabled={servings <= 1}
                  aria-label="Decrease servings"
                  title={servings <= 1 ? 'Minimum 1 serving' : 'Decrease servings'}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                </button>

                <div className="gl-stepper-value-wrap">
                  <span className="gl-stepper-value">{servings}</span>
                  <span className="gl-stepper-unit">{servings === 1 ? 'serving' : 'servings'}</span>
                </div>

                <button
                  className="gl-stepper-btn"
                  onClick={handleIncrement}
                  disabled={servings >= 12}
                  aria-label="Increase servings"
                  title={servings >= 12 ? 'Maximum 12 servings' : 'Increase servings'}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                </button>
              </div>

              <div className="gl-serving-footer-note">
                Quantities calibrated for <strong>{servings} {servings === 1 ? 'portion' : 'portions'}</strong> across all selected meal recipes.
              </div>
            </div>

            {/* 2. PROGRESS & CONTRIBUTING MEALS BAR */}
            <div className="gl-summary-bar">
              <div className="gl-progress-col">
                <div className="gl-progress-header">
                  <span className="gl-progress-text">
                    <strong>{checkedCount}</strong> of <strong>{totalItemsCount}</strong> items collected
                  </span>
                  <span className="gl-progress-pct">{progressPct}%</span>
                </div>
                <div className="gl-progress-track">
                  <div
                    className="gl-progress-fill"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              {/* Source Meals Chips */}
              <div className="gl-meals-chips-wrap">
                <span className="gl-meals-chips-label">Contributing Meals:</span>
                <div className="gl-chips-list">
                  {addedMeals.map((m) => {
                    const mealKey = m.mealId || `${m.dayIdx}-${m.slot}`;
                    const slotFormatted = (m.slot || 'meal').charAt(0).toUpperCase() + (m.slot || 'meal').slice(1);
                    const label = `${m.dayName || 'Day'} ${slotFormatted}`;
                    return (
                      <span key={mealKey} className="gl-meal-chip">
                        <span>{label}</span>
                        {onRemoveMeal && (
                          <button
                            className="gl-chip-remove"
                            onClick={() => onRemoveMeal(mealKey)}
                            title={`Remove ${label} from grocery list`}
                            aria-label={`Remove ${label}`}
                          >
                            ×
                          </button>
                        )}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 3. CATEGORIZED INGREDIENT LISTS */}
            <div className="gl-categories-list">
              {Object.entries(byCategory).map(([category, catItems]) => (
                <div key={category} className="gl-category-card">
                  <div className="gl-category-header">
                    <h3 className="gl-category-title">{category}</h3>
                    <span className="gl-category-count">{catItems.length} {catItems.length === 1 ? 'item' : 'items'}</span>
                  </div>

                  <div className="gl-items-table">
                    {catItems.map((item) => {
                      const isChecked = Boolean(checkedItems[item.key]);
                      return (
                        <label
                          key={item.key}
                          className={`gl-item-row ${isChecked ? 'checked' : ''}`}
                        >
                          <div className="gl-item-left">
                            <input
                              type="checkbox"
                              className="gl-checkbox"
                              checked={isChecked}
                              onChange={() => onToggleChecked && onToggleChecked(item.key)}
                            />
                            <div className="gl-item-name-col">
                              <span className="gl-item-name">{item.name}</span>
                              {item.sources && item.sources.length > 0 && (
                                <span className="gl-item-sources">
                                  {item.sources.join(' · ')}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="gl-item-right">
                            <span className="gl-item-qty">{item.quantityFormatted}</span>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Bottom Actions */}
            <div className="gl-bottom-actions">
              <button className="gl-btn-primary" onClick={onBack}>
                <span>Continue to Meal Dashboard</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </button>
            </div>
          </div>
        )}

        {/* Footer */}
        <footer className="gl-footer">
          <div className="gl-footer-brand">
            PlanMyDiet <span style={{ fontWeight: 400, color: 'var(--pd-text-muted)' }}>— Mindful nourishment crafted for longevity.</span>
          </div>
          <div>© 2025 PlanMyDiet. All rights reserved.</div>
        </footer>
      </div>
    </div>
  );
}
