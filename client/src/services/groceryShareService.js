/**
 * groceryShareService.js
 * Formats the current grocery-list state into clean shareable text and shares it
 * via the Web Share API (`navigator.share`) with a graceful clipboard fallback.
 */

function normalizeGroceryInput(groceryInput, options = {}) {
  if (Array.isArray(groceryInput)) {
    const byCategory = {};
    groceryInput.forEach((item) => {
      const cat = item.category || 'Grocery Items';
      if (!byCategory[cat]) byCategory[cat] = [];
      byCategory[cat].push(item);
    });
    return {
      items: groceryInput,
      byCategory,
      servings: options.servings || 1,
      weekNumber: options.weekNumber || 1,
      dateLabel: options.dateLabel || formatLocalDate()
    };
  }

  const data = groceryInput || {};
  const items = Array.isArray(data.items) ? data.items : [];
  let byCategory = data.byCategory;

  if (!byCategory || typeof byCategory !== 'object') {
    byCategory = {};
    items.forEach((item) => {
      const cat = item.category || 'Grocery Items';
      if (!byCategory[cat]) byCategory[cat] = [];
      byCategory[cat].push(item);
    });
  }

  return {
    items,
    byCategory,
    servings: data.servings ?? options.servings ?? 1,
    weekNumber: data.weekNumber ?? options.weekNumber ?? 1,
    dateLabel: data.dateLabel ?? options.dateLabel ?? formatLocalDate()
  };
}

export function formatLocalDate(date = new Date()) {
  try {
    return date.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch (e) {
    return date.toISOString().slice(0, 10);
  }
}

/**
 * Generates clean formatted text from the current grocery-list state.
 */
export function formatGroceryShareText(groceryInput, options = {}) {
  const { items, byCategory, servings, weekNumber, dateLabel } = normalizeGroceryInput(groceryInput, options);

  if (!items || items.length === 0) {
    return '';
  }

  const lines = [];
  lines.push('PlanMyDiet — Weekly Grocery List');
  lines.push(`Week ${weekNumber} · ${dateLabel} · ${servings} ${servings === 1 ? 'serving' : 'servings'}`);
  lines.push('');

  Object.entries(byCategory).forEach(([category, catItems]) => {
    if (!catItems || catItems.length === 0) return;
    lines.push(`${category}:`);
    catItems.forEach((item) => {
      const qtyPart =
        item.quantityFormatted ||
        (item.displayQty !== undefined && item.unit !== undefined
          ? `${item.displayQty} ${item.unit}`.trim()
          : `${item.qty ?? ''} ${item.unit ?? ''}`.trim());

      if (qtyPart) {
        lines.push(`• ${item.name} — ${qtyPart}`);
      } else {
        lines.push(`• ${item.name}`);
      }
    });
    lines.push('');
  });

  return lines.join('\n').trim();
}

async function copyTextToClipboard(text) {
  if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      // Fall through to legacy textarea copy fallback
    }
  }

  if (typeof document !== 'undefined') {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      const success = document.execCommand('copy');
      document.body.removeChild(textarea);
      return success;
    } catch (e) {
      document.body.removeChild(textarea);
      return false;
    }
  }

  return false;
}

/**
 * Shares the current grocery list using the Web Share API when supported,
 * otherwise copies to clipboard with a clear confirmation message.
 */
export async function shareGroceryList(groceryInput, options = {}) {
  const shareText = formatGroceryShareText(groceryInput, options);

  if (!shareText) {
    return {
      ok: false,
      reason: 'empty',
      message: 'Your grocery list is empty. Add meals first before sharing.'
    };
  }

  const sharePayload = {
    title: 'PlanMyDiet — Weekly Grocery List',
    text: shareText
  };

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    const canShare =
      typeof navigator.canShare !== 'function' || navigator.canShare(sharePayload);

    if (canShare) {
      try {
        await navigator.share(sharePayload);
        return {
          ok: true,
          method: 'native',
          message: 'Grocery list shared.'
        };
      } catch (err) {
        // User dismissed the share dialog — handle silently and gracefully
        if (err && (err.name === 'AbortError' || err.name === 'CanceledError')) {
          return {
            ok: false,
            reason: 'cancelled',
            message: ''
          };
        }
        // For other browser errors (e.g., blocked gesture/context), fall back to clipboard below
      }
    }
  }

  const copied = await copyTextToClipboard(shareText);
  if (copied) {
    return {
      ok: true,
      method: 'clipboard',
      message: 'Grocery list copied to clipboard.'
    };
  }

  return {
    ok: false,
    reason: 'unsupported',
    message: 'Unable to access share sheet or clipboard in this browser.'
  };
}
