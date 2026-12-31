import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { formatMoney } from '../data/presets.js';

function hexToRgb(hex = '#047857') {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return rgb(Number.isFinite(r) ? r : 0.02, Number.isFinite(g) ? g : 0.47, Number.isFinite(b) ? b : 0.34);
}

// Wrap long lines safely within maxWidth
function wrapText(text, font, size, maxWidth) {
  const out = [];
  for (const raw of String(text || '').split('\n')) {
    if (!raw.trim()) { out.push(''); continue; }
    const words = raw.split(/\s+/);
    let line = '';
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (font.widthOfTextAtSize(test, size) <= maxWidth) {
        line = test;
      } else {
        if (line) out.push(line);
        line = w;
      }
    }
    if (line) out.push(line);
  }
  return out;
}

// Avoid pdf-lib WinAnsi crashes from stray symbols
function safePdfText(str = '') {
  return String(str)
    .replace(/₹/g, 'INR ')
    .replace(/—/g, '-')
    .replace(/–/g, '-')
    .replace(/[^\x09\x0A\x0D\x20-\xFF]/g, '');
}

export async function downloadInvoicePdf(inv, totals) {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595.28, 841.89]); // A4
  const { width, height } = page.getSize();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  const accent = hexToRgb(inv.accent || '#047857');
  const ink = rgb(0.06, 0.09, 0.16);
  const muted = rgb(0.39, 0.45, 0.55);
  const rule = rgb(0.89, 0.91, 0.94);
  const margin = 46;
  const contentW = width - margin * 2;

  // Top accent bar
  page.drawRectangle({ x: 0, y: height - 8, width, height: 8, color: accent });

  let y = height - 52;

  // Optional embedded logo (PNG/JPG data URL)
  let logoRightX = margin;
  if (inv.logoDataUrl) {
    try {
      const base64 = inv.logoDataUrl.split(',')[1];
      const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
      const img = inv.logoDataUrl.includes('image/png') ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
      const scale = Math.min(44 / img.height, 130 / img.width);
      const lw = img.width * scale;
      const lh = img.height * scale;
      page.drawImage(img, { x: margin, y: y - lh + 10, width: lw, height: lh });
      logoRightX = margin + lw + 12;
    } catch { /* ignore invalid image */ }
  }

  // Document type & number (right)
  const docType = safePdfText(inv.docType || 'INVOICE');
  const dtW = bold.widthOfTextAtSize(docType, 22);
  page.drawText(docType, { x: width - margin - dtW, y: y - 4, size: 22, font: bold, color: accent });
  const numStr = `# ${safePdfText(inv.number || 'INV-001')}`;
  page.drawText(numStr, { x: width - margin - font.widthOfTextAtSize(numStr, 10), y: y - 20, size: 10, font, color: muted });

  // From block (left)
  const fromTitle = safePdfText(inv.fromName || 'Your Business');
  page.drawText(fromTitle, { x: logoRightX, y: y - 2, size: 14, font: bold, color: ink });
  let fy = y - 18;
  for (const line of wrapText(safePdfText(inv.fromDetails || ''), font, 9, 250)) {
    page.drawText(line, { x: logoRightX, y: fy, size: 9, font, color: muted });
    fy -= 12.5;
  }

  y = Math.min(fy, y - 54) - 18;
  page.drawLine({ start: { x: margin, y }, end: { x: width - margin, y }, thickness: 0.75, color: rule });
  y -= 22;

  // Bill To (left) + Dates (right)
  page.drawText('BILL TO', { x: margin, y, size: 8, font: bold, color: muted });
  let cy = y - 15;
  page.drawText(safePdfText(inv.toName || 'Client Name'), { x: margin, y: cy, size: 11.5, font: bold, color: ink });
  cy -= 14;
  for (const line of wrapText(safePdfText(inv.toDetails || ''), font, 9, 260)) {
    page.drawText(line, { x: margin, y: cy, size: 9, font, color: muted });
    cy -= 12.5;
  }

  const metaRows = [
    ['Issued', safePdfText(inv.issueDate || '')],
    ['Due', safePdfText(inv.dueDate || '')],
    ['Currency', safePdfText(inv.currency || 'USD')],
  ];
  let my = y;
  for (const [k, v] of metaRows) {
    if (!v) continue;
    page.drawText(k.toUpperCase(), { x: width - margin - 165, y: my, size: 8, font: bold, color: muted });
    const vw = font.widthOfTextAtSize(v, 9.5);
    page.drawText(v, { x: width - margin - vw, y: my, size: 9.5, font, color: ink });
    my -= 16;
  }

  y = Math.min(cy, my) - 24;

  // Table header
  page.drawRectangle({ x: margin, y: y - 6, width: contentW, height: 24, color: rgb(0.96, 0.97, 0.98) });
  page.drawText('DESCRIPTION', { x: margin + 8, y: y + 2, size: 8, font: bold, color: muted });
  page.drawText('QTY', { x: width - margin - 190, y: y + 2, size: 8, font: bold, color: muted });
  page.drawText('RATE', { x: width - margin - 135, y: y + 2, size: 8, font: bold, color: muted });
  const amtHdr = 'AMOUNT';
  page.drawText(amtHdr, { x: width - margin - 8 - bold.widthOfTextAtSize(amtHdr, 8), y: y + 2, size: 8, font: bold, color: muted });
  y -= 26;

  // Line items
  for (const item of inv.items || []) {
    const qty = Number(item.qty) || 0;
    const rate = Number(item.rate) || 0;
    const lines = wrapText(safePdfText(item.desc || 'Item'), font, 9.2, contentW - 210);
    const titleLine = lines[0] || '';
    const subLines = lines.slice(1);
    const rowH = Math.max(24, 14 + subLines.length * 12 + 8);

    if (y - rowH < 130) break; // keep clean single-page A4

    page.drawText(titleLine, { x: margin + 8, y: y - 2, size: 9.5, font: bold, color: ink });
    let sy = y - 14;
    for (const sl of subLines) {
      page.drawText(sl, { x: margin + 8, y: sy, size: 8.5, font, color: muted });
      sy -= 11.5;
    }

    const qtyStr = String(qty);
    page.drawText(qtyStr, { x: width - margin - 190, y: y - 2, size: 9.2, font, color: ink });
    const rateStr = safePdfText(formatMoney(rate, inv.currency));
    page.drawText(rateStr, { x: width - margin - 135, y: y - 2, size: 9.2, font, color: ink });
    const amtStr = safePdfText(formatMoney(qty * rate, inv.currency));
    page.drawText(amtStr, { x: width - margin - 8 - bold.widthOfTextAtSize(amtStr, 9.2), y: y - 2, size: 9.2, font: bold, color: ink });

    y -= rowH;
    page.drawLine({ start: { x: margin, y: y + 6 }, end: { x: width - margin, y: y + 6 }, thickness: 0.5, color: rule });
  }

  y -= 10;

  // Totals box (right)
  const tx = width - margin - 215;
  const drawTotalRow = (label, value, isBold = false) => {
    const f = isBold ? bold : font;
    const sz = isBold ? 11.5 : 9.5;
    page.drawText(safePdfText(label), { x: tx, y, size: sz, font: f, color: isBold ? ink : muted });
    const v = safePdfText(value);
    page.drawText(v, { x: width - margin - 8 - f.widthOfTextAtSize(v, sz), y, size: sz, font: f, color: isBold ? accent : ink });
    y -= isBold ? 20 : 16;
  };

  drawTotalRow('Subtotal', formatMoney(totals.subtotal, inv.currency));
  if (totals.discountAmt > 0) drawTotalRow(`Discount (${inv.discountRate}%)`, `-${formatMoney(totals.discountAmt, inv.currency)}`);
  if (totals.taxAmt > 0) drawTotalRow(`${inv.taxLabel || 'Tax'} (${inv.taxRate}%)`, formatMoney(totals.taxAmt, inv.currency));

  page.drawRectangle({ x: tx - 10, y: y - 6, width: 233, height: 28, color: rgb(0.95, 0.98, 0.96) });
  y += 2;
  drawTotalRow('Total Due', formatMoney(totals.total, inv.currency), true);

  // Payment details & notes (bottom)
  let ny = Math.max(125, y - 34);
  if (inv.paymentDetails?.trim()) {
    page.drawText('PAYMENT DETAILS', { x: margin, y: ny, size: 8, font: bold, color: muted });
    ny -= 13;
    for (const l of wrapText(safePdfText(inv.paymentDetails), font, 8.8, contentW)) {
      page.drawText(l, { x: margin, y: ny, size: 8.8, font, color: ink });
      ny -= 12;
    }
    ny -= 8;
  }
  if (inv.notes?.trim()) {
    page.drawText('NOTES / TERMS', { x: margin, y: ny, size: 8, font: bold, color: muted });
    ny -= 13;
    for (const l of wrapText(safePdfText(inv.notes), font, 8.6, contentW)) {
      page.drawText(l, { x: margin, y: ny, size: 8.6, font, color: muted });
      ny -= 11.5;
    }
  }

  // Subtle footer line
  page.drawLine({ start: { x: margin, y: 40 }, end: { x: width - margin, y: 40 }, thickness: 0.5, color: rule });
  page.drawText('Generated with Freelance Bill Studio (100% browser-local PDF)', { x: margin, y: 26, size: 7.5, font, color: muted });

  const bytes = await doc.save();
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${(inv.number || 'invoice').replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
