import { jsPDF } from 'jspdf';
import { formatLocalDate } from './groceryShareService.js';

const COLORS = {
  green: [19, 54, 38],      // #133626
  rust: [156, 63, 34],      // #9C3F22
  muted: [86, 101, 92],     // #56655C
  subtle: [122, 139, 128],  // #7A8B80
  sand: [243, 237, 228],    // #F3EDE4
  border: [234, 225, 210],  // #EAE1D2
  darkText: [24, 34, 28],   // #18221C
  white: [255, 255, 255]
};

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
      servings: options.servings ?? 1,
      checkedItems: options.checkedItems || {},
      weekNumber: options.weekNumber ?? 1,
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
    checkedItems: data.checkedItems ?? options.checkedItems ?? {},
    weekNumber: data.weekNumber ?? options.weekNumber ?? 1,
    dateLabel: data.dateLabel ?? options.dateLabel ?? formatLocalDate()
  };
}

/**
 * Draws a crisp vector checkbox with an optional checkmark if the item is checked.
 */
function drawCheckbox(doc, x, y, size, isChecked) {
  doc.setDrawColor(...COLORS.green);
  doc.setLineWidth(0.35);

  if (isChecked) {
    doc.setFillColor(...COLORS.green);
    doc.roundedRect(x, y, size, size, 0.7, 0.7, 'FD');

    // Checkmark polyline
    doc.setDrawColor(...COLORS.white);
    doc.setLineWidth(0.5);
    doc.line(x + size * 0.22, y + size * 0.52, x + size * 0.44, y + size * 0.75);
    doc.line(x + size * 0.44, y + size * 0.75, x + size * 0.8, y + size * 0.28);
  } else {
    doc.setFillColor(...COLORS.white);
    doc.roundedRect(x, y, size, size, 0.7, 0.7, 'FD');
  }
}

function drawCategoryBanner(doc, categoryName, countLabel, leftMargin, contentWidth, y, isContinuation = false) {
  const bannerHeight = 7.5;
  doc.setFillColor(...COLORS.sand);
  doc.roundedRect(leftMargin, y, contentWidth, bannerHeight, 1.5, 1.5, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...COLORS.green);
  const titleText = isContinuation
    ? `${categoryName.toUpperCase()} (cont.)`
    : categoryName.toUpperCase();
  doc.text(titleText, leftMargin + 3.5, y + 5.1);

  if (countLabel) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...COLORS.muted);
    doc.text(countLabel, leftMargin + contentWidth - 3.5, y + 5.1, { align: 'right' });
  }

  return y + bannerHeight + 3;
}

/**
 * Builds the jsPDF document instance from the current grocery-list state.
 * Separated from saving so it can be cleanly verified in unit tests.
 */
export function buildGroceryPDFDoc(groceryInput, options = {}) {
  const { items, byCategory, servings, checkedItems, weekNumber, dateLabel } =
    normalizeGroceryInput(groceryInput, options);

  if (!items || items.length === 0) {
    return {
      ok: false,
      reason: 'empty',
      message: 'Your grocery list is empty. Add meals first before downloading a PDF.'
    };
  }

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const leftMargin = 16;
  const rightMargin = 16;
  const topMargin = 16;
  const bottomMargin = 18;
  const contentWidth = pageWidth - leftMargin - rightMargin;

  let cursorY = topMargin;

  // --- DOCUMENT HEADER ---
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...COLORS.rust);
  doc.text('PLAN MY DIET', leftMargin, cursorY);

  cursorY += 7;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(...COLORS.green);
  doc.text('Weekly Grocery List', leftMargin, cursorY);

  cursorY += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(...COLORS.muted);
  const servingLabel = `${servings} ${servings === 1 ? 'serving' : 'servings'}`;
  const itemLabel = `${items.length} ${items.length === 1 ? 'item' : 'items'}`;
  doc.text(`Week ${weekNumber}  |  ${dateLabel}  |  ${servingLabel}  |  ${itemLabel}`, leftMargin, cursorY);

  cursorY += 4;
  doc.setDrawColor(...COLORS.border);
  doc.setLineWidth(0.4);
  doc.line(leftMargin, cursorY, pageWidth - rightMargin, cursorY);
  cursorY += 7;

  const ensurePageSpace = (neededHeight, currentCategory = null) => {
    if (cursorY + neededHeight <= pageHeight - bottomMargin) {
      return false;
    }
    doc.addPage();
    cursorY = topMargin;

    // Compact continuation header
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...COLORS.muted);
    doc.text(`PLAN MY DIET — Weekly Grocery List (Week ${weekNumber})`, leftMargin, cursorY);
    cursorY += 3;
    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.3);
    doc.line(leftMargin, cursorY, pageWidth - rightMargin, cursorY);
    cursorY += 6;

    if (currentCategory) {
      cursorY = drawCategoryBanner(doc, currentCategory, null, leftMargin, contentWidth, cursorY, true);
    }
    return true;
  };

  // --- CATEGORIES & ITEMS ---
  const categoryEntries = Object.entries(byCategory).filter(([, catItems]) => catItems && catItems.length > 0);

  categoryEntries.forEach(([category, catItems]) => {
    // Keep category banner paired with at least its first item (avoid orphaned header)
    ensurePageSpace(22);

    const catCountLabel = `${catItems.length} ${catItems.length === 1 ? 'item' : 'items'}`;
    cursorY = drawCategoryBanner(doc, category, catCountLabel, leftMargin, contentWidth, cursorY, false);

    catItems.forEach((item, idx) => {
      const isChecked = Boolean(item.key && checkedItems[item.key]);
      const nameStr = String(item.name || 'Ingredient');
      const qtyVal =
        item.displayQty !== undefined
          ? String(item.displayQty)
          : item.qty !== undefined && item.qty !== null
          ? String(item.qty)
          : '';
      const unitStr = String(item.unit || '').trim();
      const qtyDisplay =
        qtyVal && unitStr
          ? `${qtyVal}  —  ${unitStr}`
          : item.quantityFormatted || `${qtyVal} ${unitStr}`.trim();

      doc.setFont('helvetica', isChecked ? 'normal' : 'bold');
      doc.setFontSize(10.5);
      const maxNameWidth = contentWidth - 52;
      const nameLines = doc.splitTextToSize(nameStr, maxNameWidth);
      const lineHeight = 5;
      const rowHeight = Math.max(8, nameLines.length * lineHeight + 3);

      ensurePageSpace(rowHeight + 2, category);

      // Checkbox aligned with first line of text
      drawCheckbox(doc, leftMargin + 2, cursorY + 0.3, 3.8, isChecked);

      // Ingredient name
      doc.setFont('helvetica', isChecked ? 'normal' : 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(...(isChecked ? COLORS.subtle : COLORS.darkText));
      doc.text(nameLines, leftMargin + 9, cursorY + 3.6);

      // Quantity & Unit (right aligned)
      if (qtyDisplay) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(...(isChecked ? COLORS.subtle : COLORS.green));
        doc.text(qtyDisplay, leftMargin + contentWidth - 2, cursorY + 3.6, { align: 'right' });
      }

      cursorY += rowHeight;

      // Subtle divider between items inside the same category
      if (idx < catItems.length - 1) {
        doc.setDrawColor(...COLORS.border);
        doc.setLineWidth(0.2);
        doc.line(leftMargin + 9, cursorY - 1.2, pageWidth - rightMargin, cursorY - 1.2);
      }
    });

    cursorY += 4.5;
  });

  // --- PAGE FOOTERS ---
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    const footerY = pageHeight - 10;
    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.25);
    doc.line(leftMargin, footerY - 3.5, pageWidth - rightMargin, footerY - 3.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...COLORS.subtle);
    doc.text('PlanMyDiet — Mindful nourishment crafted for longevity.', leftMargin, footerY);
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - rightMargin, footerY, { align: 'right' });
  }

  const filename = `PlanMyDiet-Grocery-List-Week-${weekNumber}.pdf`;

  return {
    ok: true,
    doc,
    filename,
    itemCount: items.length,
    pageCount: totalPages
  };
}

/**
 * Generates and downloads a formatted PDF of the user's current grocery list.
 */
export function generateGroceryPDF(groceryInput, options = {}) {
  const result = buildGroceryPDFDoc(groceryInput, options);
  if (!result.ok) {
    return result;
  }

  result.doc.save(result.filename);

  return {
    ok: true,
    filename: result.filename,
    itemCount: result.itemCount,
    pageCount: result.pageCount,
    message: `Downloaded ${result.filename}`
  };
}
