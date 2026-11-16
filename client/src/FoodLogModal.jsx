import React, { useState, useEffect, useRef } from 'react';
import { apiUrl } from './apiConfig';
import './FoodLogModal.css';

export default function FoodLogModal({
  isOpen,
  onClose,
  meal, // the planned meal object { slot, items, totals }
  dayIdx = 0,
  dayName = 'Monday',
  existingLog = null, // if editing an existing food log
  onSaveLog, // callback (logData) => void
  onDeleteLog // callback (logId) => void
}) {
  if (!isOpen) return null;

  const slot = meal?.slot || existingLog?.slot || 'lunch';
  const slotFormatted = slot.charAt(0).toUpperCase() + slot.slice(1);

  // Compute recommended meal defaults
  const recommendedTitle = meal?.items
    ? meal.items.map(x => x.name.replace(/\s*\([^)]*\)/g, '').trim()).join(' + ')
    : 'Recommended Meal';

  const baseKcal = Math.round(meal?.totals?.kcal || 500);
  const baseProtein = Math.round(meal?.totals?.proteinG || 25);
  const baseCarbs = Math.round(meal?.totals?.carbsG || ((baseKcal * 0.5) / 4));
  const baseFat = Math.round(meal?.totals?.fatG || ((baseKcal * 0.25) / 9));
  const baseFibre = Math.round(meal?.totals?.fibreG || 6);

  // Modal State
  const [logType, setLogType] = useState(existingLog?.isCustom ? 'custom' : 'recommended');
  const [servings, setServings] = useState(existingLog ? Number(existingLog.servings) || 1 : 1);
  const [notes, setNotes] = useState(existingLog?.notes || '');

  // Custom meal states
  const [customTitle, setCustomTitle] = useState(existingLog?.isCustom ? existingLog.mealTitle : '');
  const [customKcal, setCustomKcal] = useState(existingLog?.isCustom ? Math.round(existingLog.totals?.kcal / (existingLog.servings || 1)) : 450);
  const [customProtein, setCustomProtein] = useState(existingLog?.isCustom ? Math.round(existingLog.totals?.proteinG / (existingLog.servings || 1)) : 20);
  const [customCarbs, setCustomCarbs] = useState(existingLog?.isCustom ? Math.round(existingLog.totals?.carbsG / (existingLog.servings || 1)) : 50);
  const [customFat, setCustomFat] = useState(existingLog?.isCustom ? Math.round(existingLog.totals?.fatG / (existingLog.servings || 1)) : 15);

  // Dish Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const searchTimeoutRef = useRef(null);

  // Debounced search for dishes
  useEffect(() => {
    if (!searchQuery || searchQuery.trim().length < 2) {
      setSearchResults([]);
      return;
    }

    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);

    searchTimeoutRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(apiUrl(`/api/dishes/search?q=${encodeURIComponent(searchQuery.trim())}`));
        const data = await res.json();
        setSearchResults(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error('Search error:', err);
      } finally {
        setSearching(false);
      }
    }, 250);

    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    };
  }, [searchQuery]);

  const handleSelectDish = (dish) => {
    setCustomTitle(dish.name);
    const serv = dish.servingGrams || 150;
    const f = serv / 100;
    setCustomKcal(Math.round((dish.per100g?.kcal || 200) * f));
    setCustomProtein(Math.round((dish.per100g?.protein || 8) * f));
    setCustomCarbs(Math.round((dish.per100g?.carb || 25) * f));
    setCustomFat(Math.round((dish.per100g?.fat || 5) * f));
    setSearchResults([]);
    setSearchQuery('');
  };

  // Calculated displayed totals based on current servings multiplier
  const effectiveBaseKcal = logType === 'recommended' ? baseKcal : Number(customKcal || 0);
  const effectiveBaseProtein = logType === 'recommended' ? baseProtein : Number(customProtein || 0);
  const effectiveBaseCarbs = logType === 'recommended' ? baseCarbs : Number(customCarbs || 0);
  const effectiveBaseFat = logType === 'recommended' ? baseFat : Number(customFat || 0);
  const effectiveBaseFibre = logType === 'recommended' ? baseFibre : Math.round(effectiveBaseCarbs * 0.15);

  const totalKcal = Math.round(effectiveBaseKcal * servings);
  const totalProtein = Math.round(effectiveBaseProtein * servings * 10) / 10;
  const totalCarbs = Math.round(effectiveBaseCarbs * servings * 10) / 10;
  const totalFat = Math.round(effectiveBaseFat * servings * 10) / 10;
  const totalFibre = Math.round(effectiveBaseFibre * servings * 10) / 10;

  const handleServingPreset = (val) => {
    setServings(val);
  };

  const handleSave = () => {
    const isCustom = logType === 'custom';
    const finalMealTitle = isCustom
      ? (customTitle.trim() || 'Custom Meal')
      : recommendedTitle;

    const items = isCustom
      ? [{ name: finalMealTitle, servingGrams: Math.round(150 * servings), kcal: totalKcal }]
      : (meal?.items || [{ name: finalMealTitle, servingGrams: 200, kcal: totalKcal }]);

    const logData = {
      id: existingLog?.id,
      dayIdx,
      slot,
      mealTitle: finalMealTitle,
      isCustom,
      servings,
      items,
      totals: {
        kcal: totalKcal,
        proteinG: totalProtein,
        carbsG: totalCarbs,
        fatG: totalFat,
        fibreG: totalFibre
      },
      notes: notes.trim(),
      loggedAt: existingLog?.loggedAt || new Date().toISOString()
    };

    onSaveLog(logData);
    onClose();
  };

  const handleDelete = () => {
    if (existingLog?.id && onDeleteLog) {
      onDeleteLog(existingLog.id);
      onClose();
    }
  };

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div className="flm-backdrop" onClick={onClose}>
      <div className="flm-dialog" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="flm-header">
          <div>
            <div className="flm-eyebrow">{dayName} · {slotFormatted}</div>
            <h2 className="flm-title">
              {existingLog ? 'Edit Logged Meal' : 'Log Food Intake'}
            </h2>
          </div>
          <button className="flm-close-btn" onClick={onClose} aria-label="Close dialog">
            &times;
          </button>
        </div>

        {/* Mode Toggle: Recommended vs Custom */}
        <div className="flm-mode-toggle">
          <button
            type="button"
            className={`flm-mode-btn ${logType === 'recommended' ? 'active' : ''}`}
            onClick={() => setLogType('recommended')}
          >
            <span>Planned Meal</span>
          </button>
          <button
            type="button"
            className={`flm-mode-btn ${logType === 'custom' ? 'active' : ''}`}
            onClick={() => setLogType('custom')}
          >
            <span>Different / Custom Meal</span>
          </button>
        </div>

        <div className="flm-body">
          {/* Option A: Recommended Plan Meal */}
          {logType === 'recommended' ? (
            <div className="flm-planned-card">
              <div className="flm-dish-name-badge">PLANNED RECIPE</div>
              <h3 className="flm-planned-title">{recommendedTitle}</h3>
              <p className="flm-planned-meta">
                Standard portion: {baseKcal} kcal · {baseProtein}g Protein · {baseCarbs}g Carbs · {baseFat}g Fat
              </p>
            </div>
          ) : (
            /* Option B: Custom / Different Meal */
            <div className="flm-custom-card">
              <label className="flm-input-label">Search Indian Dish or Type Custom Name</label>
              <div className="flm-search-wrap">
                <input
                  type="text"
                  className="flm-input"
                  placeholder="e.g. Moong Dal Khichdi, Poha, Paneer Paratha..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searching && <span className="flm-searching-indicator">Searching...</span>}
              </div>

              {/* Autocomplete Results */}
              {searchResults.length > 0 && (
                <div className="flm-search-dropdown">
                  {searchResults.map((dish) => (
                    <div
                      key={dish.id}
                      className="flm-search-item"
                      onClick={() => handleSelectDish(dish)}
                    >
                      <div className="flm-item-title">{dish.name}</div>
                      <div className="flm-item-sub">
                        {dish.role} · {Math.round((dish.per100g?.kcal || 0) * ((dish.servingGrams || 150) / 100))} kcal ({dish.servingGrams}g)
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Custom Dish Fields */}
              <div className="flm-field-group">
                <label className="flm-input-label">Dish / Meal Name</label>
                <input
                  type="text"
                  className="flm-input"
                  placeholder="What did you eat?"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                />
              </div>

              <div className="flm-macros-inputs-row">
                <div className="flm-macro-input-col">
                  <label className="flm-macro-label">Calories</label>
                  <input
                    type="number"
                    min="0"
                    className="flm-input mini"
                    value={customKcal}
                    onChange={(e) => setCustomKcal(Number(e.target.value))}
                  />
                  <span className="flm-macro-unit">kcal</span>
                </div>
                <div className="flm-macro-input-col">
                  <label className="flm-macro-label">Protein</label>
                  <input
                    type="number"
                    min="0"
                    className="flm-input mini"
                    value={customProtein}
                    onChange={(e) => setCustomProtein(Number(e.target.value))}
                  />
                  <span className="flm-macro-unit">g</span>
                </div>
                <div className="flm-macro-input-col">
                  <label className="flm-macro-label">Carbs</label>
                  <input
                    type="number"
                    min="0"
                    className="flm-input mini"
                    value={customCarbs}
                    onChange={(e) => setCustomCarbs(Number(e.target.value))}
                  />
                  <span className="flm-macro-unit">g</span>
                </div>
                <div className="flm-macro-input-col">
                  <label className="flm-macro-label">Fat</label>
                  <input
                    type="number"
                    min="0"
                    className="flm-input mini"
                    value={customFat}
                    onChange={(e) => setCustomFat(Number(e.target.value))}
                  />
                  <span className="flm-macro-unit">g</span>
                </div>
              </div>
            </div>
          )}

          {/* Portion & Serving Multiplier Control */}
          <div className="flm-servings-section">
            <div className="flm-servings-header">
              <label className="flm-input-label">Portion Eaten (Servings)</label>
              <span className="flm-servings-current">
                {servings}x {servings === 1 ? 'portion' : 'portions'}
              </span>
            </div>

            {/* Quick Presets */}
            <div className="flm-presets-row">
              {[0.5, 0.75, 1.0, 1.25, 1.5, 2.0].map((val) => (
                <button
                  key={val}
                  type="button"
                  className={`flm-preset-btn ${servings === val ? 'active' : ''}`}
                  onClick={() => handleServingPreset(val)}
                >
                  {val === 0.5 ? '½ (0.5x)' : val === 1.0 ? '1x Std' : `${val}x`}
                </button>
              ))}
            </div>

            {/* Custom Stepper */}
            <div className="flm-stepper-row">
              <button
                type="button"
                className="flm-step-btn"
                onClick={() => setServings(Math.max(0.25, Math.round((servings - 0.25) * 100) / 100))}
                disabled={servings <= 0.25}
              >
                &minus;
              </button>
              <input
                type="number"
                step="0.1"
                min="0.1"
                max="10"
                className="flm-stepper-input"
                value={servings}
                onChange={(e) => setServings(Math.max(0.1, Number(e.target.value) || 1))}
              />
              <button
                type="button"
                className="flm-step-btn"
                onClick={() => setServings(Math.min(10, Math.round((servings + 0.25) * 100) / 100))}
              >
                +
              </button>
            </div>
          </div>

          {/* Real-time Nutrition Summary Banner */}
          <div className="flm-nutrition-preview">
            <div className="flm-preview-col main">
              <span className="flm-prev-val">{totalKcal}</span>
              <span className="flm-prev-lbl">Total kcal</span>
            </div>
            <div className="flm-prev-divider" />
            <div className="flm-preview-col">
              <span className="flm-prev-val">{totalProtein}g</span>
              <span className="flm-prev-lbl">Protein</span>
            </div>
            <div className="flm-preview-col">
              <span className="flm-prev-val">{totalCarbs}g</span>
              <span className="flm-prev-lbl">Carbs</span>
            </div>
            <div className="flm-preview-col">
              <span className="flm-prev-val">{totalFat}g</span>
              <span className="flm-prev-lbl">Fat</span>
            </div>
          </div>

          {/* Notes */}
          <div className="flm-notes-section">
            <label className="flm-input-label">Notes (Optional)</label>
            <textarea
              className="flm-textarea"
              rows="2"
              placeholder="e.g. Leftover portion, added extra green salad, ate with family..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flm-footer">
          {existingLog ? (
            <div className="flm-footer-split">
              <button
                type="button"
                className="flm-btn-delete"
                onClick={handleDelete}
              >
                Delete Log
              </button>
              <div className="flm-footer-right">
                <button
                  type="button"
                  className="flm-btn-cancel"
                  onClick={onClose}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="flm-btn-save"
                  onClick={handleSave}
                >
                  Update Log
                </button>
              </div>
            </div>
          ) : (
            <div className="flm-footer-right full">
              <button
                type="button"
                className="flm-btn-cancel"
                onClick={onClose}
              >
                Cancel
              </button>
              <button
                type="button"
                className="flm-btn-save"
                onClick={handleSave}
              >
                Save & Log Meal
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
