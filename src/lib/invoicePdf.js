import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { PAPER_FORMATS, formatMoney } from '../data/presets.js';
import { amountToWords } from './calc.js';

function hexToRgb(hex = '#047857') {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return rgb(Number.isFinite(r) ? r : 0.02, Number.isFinite(g) ? g : 0.47, Number.isFinite(b) ? b : 0.34);
}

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

function safePdfText(str = '') {
  return String(str)
    .replace(/₹/g, 'INR ')
    .replace(/—/g, '-')
    .replace(/–/g, '-')
    .replace(/·/g, ' | ')
    .replace(/[^\x09\x0A\x0D\x20-\xFF]/g, '');
}

async function embedDataImage(doc, dataUrl) {
  if (!dataUrl) return null;
  try {
    const base64 = dataUrl.split(',')[1];
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    return dataUrl.includes('image/png') ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
  } catch {
    return null;
  }
}

async function downloadThermalPdf(doc, inv, totals, font, bold, accent, ink, muted, rule) {
  const w = 226.77; // 80mm
  const margin = 12;
  const cw = w - margin * 2;
  const estH = 320 + (inv.items?.length || 1) * 38;
  const page = doc.addPage([w, Math.max(420, estH)]);
  let y = page.getHeight() - 20;

  const center = (text, sz, f, col = ink) => {
    const t = safePdfText(text);
    const tw = f.widthOfTextAtSize(t, sz);
    page.drawText(t, { x: Math.max(margin, (w - tw) / 2), y, size: sz, font: f, color: col });
    y -= sz + 4;
  };

  center(inv.fromName || 'Your Business', 11, bold);
  if (inv.fromTagline) center(inv.fromTagline, 7, font, muted);
  if (inv.fromTaxId) center(`${inv.fromTaxLabel || 'PAN / VAT'}: ${inv.fromTaxId}`, 7.5, bold, ink);
  for (const l of wrapText(safePdfText(inv.fromDetails || ''), font, 7, cw)) center(l, 7, font, muted);

  y -= 4;
  page.drawLine({ start: { x: margin, y }, end: { x: w - margin, y }, thickness: 0.5, dashArray: [2, 2], color: rule });
  y -= 12;

  center(inv.docType || 'RECEIPT', 10, bold, accent);
  center(`# ${inv.number || 'INV-001'}  |  ${inv.issueDate || ''}`, 7, font, muted);
  if (inv.toName) center(`To: ${inv.toName}${inv.toTaxId ? ` (${inv.toTaxId})` : ''}`, 7, font, ink);

  y -= 4;
  page.drawLine({ start: { x: margin, y }, end: { x: w - margin, y }, thickness: 0.5, dashArray: [2, 2], color: rule });
  y -= 12;

  for (const it of inv.items || []) {
    const qty = Number(it.qty) || 0;
    const rate = Number(it.rate) || 0;
    const desc = safePdfText(String(it.desc || 'Item').split('\n')[0]);
    const lines = wrapText(desc, bold, 7.5, cw);
    for (const l of lines) {
      page.drawText(l, { x: margin, y, size: 7.5, font: bold, color: ink });
      y -= 10;
    }
    const left = `${qty} x ${safePdfText(formatMoney(rate, inv.currency))}`;
    const right = safePdfText(formatMoney(qty * rate, inv.currency));
    page.drawText(left, { x: margin, y, size: 7.2, font, color: muted });
    page.drawText(right, { x: w - margin - bold.widthOfTextAtSize(right, 7.5), y, size: 7.5, font: bold, color: ink });
    y -= 13;
  }

  page.drawLine({ start: { x: margin, y: y + 4 }, end: { x: w - margin, y: y + 4 }, thickness: 0.5, dashArray: [2, 2], color: rule });
  y -= 8;

  const row = (l, r, f = font, col = ink) => {
    const rr = safePdfText(r);
    page.drawText(safePdfText(l), { x: margin, y, size: f === bold ? 9 : 7.5, font: f, color: col });
    page.drawText(rr, { x: w - margin - f.widthOfTextAtSize(rr, f === bold ? 9 : 7.5), y, size: f === bold ? 9 : 7.5, font: f, color: f === bold ? accent : col });
    y -= 12;
  };
  row('Subtotal', formatMoney(totals.subtotal, inv.currency));
  if (totals.discountAmt > 0) row(`Discount (${inv.discountRate}%)`, `-${formatMoney(totals.discountAmt, inv.currency)}`);
  if (totals.taxAmt > 0) row(`${inv.taxLabel || 'VAT'} (${inv.taxRate}%)`, formatMoney(totals.taxAmt, inv.currency));
  row('TOTAL', formatMoney(totals.total, inv.currency), bold);

  if (inv.notes) {
    y -= 6;
    for (const l of wrapText(safePdfText(inv.notes), font, 6.8, cw)) center(l, 6.8, font, muted);
  }
}

export async function downloadInvoicePdf(inv, totals) {
  const doc = await PDFDocument.create();
  const fmt = PAPER_FORMATS.find((p) => p.id === inv.paperFormat) || PAPER_FORMATS[0];
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const accent = hexToRgb(inv.accent || '#047857');
  const ink = rgb(0.06, 0.09, 0.16);
  const muted = rgb(0.39, 0.45, 0.55);
  const rule = rgb(0.86, 0.89, 0.92);

  if (fmt.id === 'thermal') {
    await downloadThermalPdf(doc, inv, totals, font, bold, accent, ink, muted, rule);
    const bytes = await doc.save();
    const blob = new Blob([bytes], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(inv.number || 'receipt').replace(/[^a-zA-Z0-9_-]/g, '_')}-80mm.pdf`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return;
  }

  const page = doc.addPage(fmt.size); // A4 or US Letter
  const { width, height } = page.getSize();
  const margin = 44;
  const contentW = width - margin * 2;

  // Top accent bar
  page.drawRectangle({ x: 0, y: height - 8, width, height: 8, color: accent });

  let y = height - 48;

  // Optional logo
  let logoRightX = margin;
  const logoMaxH = Math.max(28, Math.min(72, Number(inv.logoSize) || 46));
  const logoImg = await embedDataImage(doc, inv.logoDataUrl);
  if (logoImg) {
    const scale = Math.min(logoMaxH / logoImg.height, 130 / logoImg.width);
    const lw = logoImg.width * scale;
    const lh = logoImg.height * scale;
    page.drawImage(logoImg, { x: margin, y: y - lh + 10, width: lw, height: lh });
    logoRightX = margin + lw + 12;
  }

  // Document type & number (right)
  const docType = safePdfText(inv.docType || 'INVOICE');
  const dtSize = docType.length > 13 ? 17 : 21;
  const dtW = bold.widthOfTextAtSize(docType, dtSize);
  page.drawText(docType, { x: width - margin - dtW, y: y - 4, size: dtSize, font: bold, color: accent });
  const numStr = `# ${safePdfText(inv.number || 'INV-001')}`;
  page.drawText(numStr, { x: width - margin - font.widthOfTextAtSize(numStr, 10), y: y - 20, size: 10, font, color: muted });
  if (inv.poRef?.trim()) {
    const poStr = `Ref: ${safePdfText(inv.poRef)}`;
    page.drawText(poStr, { x: width - margin - font.widthOfTextAtSize(poStr, 8.5), y: y - 33, size: 8.5, font, color: muted });
  }

  // Company / From block (left)
  page.drawText(safePdfText(inv.fromName || 'Your Business'), { x: logoRightX, y: y - 2, size: 14, font: bold, color: ink });
  let fy = y - 16;
  if (inv.fromTagline?.trim()) {
    page.drawText(safePdfText(inv.fromTagline), { x: logoRightX, y: fy, size: 8.5, font, color: accent });
    fy -= 12;
  }
  if (inv.fromTaxId?.trim()) {
    page.drawText(safePdfText(`${inv.fromTaxLabel || 'PAN / VAT No.'}: ${inv.fromTaxId}`), { x: logoRightX, y: fy, size: 8.8, font: bold, color: ink });
    fy -= 12.5;
  }
  for (const line of wrapText(safePdfText(inv.fromDetails || ''), font, 8.8, 250)) {
    page.drawText(line, { x: logoRightX, y: fy, size: 8.8, font, color: muted });
    fy -= 12;
  }

  y = Math.min(fy, y - Math.max(48, logoMaxH)) - 14;
  page.drawLine({ start: { x: margin, y }, end: { x: width - margin, y }, thickness: 0.75, color: rule });
  y -= 20;

  // Bill To (left) + Dates (right)
  page.drawText(inv.docType === 'QUOTATION' || inv.docType === 'ESTIMATE' ? 'PREPARED FOR' : 'BILL TO', { x: margin, y, size: 7.8, font: bold, color: muted });
  let cy = y - 14;
  page.drawText(safePdfText(inv.toName || 'Client Name'), { x: margin, y: cy, size: 11, font: bold, color: ink });
  cy -= 13;
  if (inv.toTaxId?.trim()) {
    page.drawText(safePdfText(`${inv.toTaxLabel || 'Client PAN / VAT'}: ${inv.toTaxId}`), { x: margin, y: cy, size: 8.5, font: bold, color: ink });
    cy -= 12;
  }
  for (const line of wrapText(safePdfText(inv.toDetails || ''), font, 8.8, 260)) {
    page.drawText(line, { x: margin, y: cy, size: 8.8, font, color: muted });
    cy -= 12;
  }

  const metaRows = [
    ['Issued', safePdfText(inv.issueDate || '')],
    [inv.docType === 'QUOTATION' || inv.docType === 'ESTIMATE' ? 'Valid Until' : 'Due Date', safePdfText(inv.dueDate || '')],
    ['Currency', safePdfText(inv.currency || 'USD')],
  ];
  let my = y;
  for (const [k, v] of metaRows) {
    if (!v) continue;
    page.drawText(k.toUpperCase(), { x: width - margin - 165, y: my, size: 7.8, font: bold, color: muted });
    const vw = font.widthOfTextAtSize(v, 9.2);
    page.drawText(v, { x: width - margin - vw, y: my, size: 9.2, font, color: ink });
    my -= 15;
  }

  y = Math.min(cy, my) - 20;

  // Table header
  const showSn = Boolean(inv.showSerial);
  const snX = margin + 8;
  const descX = showSn ? margin + 32 : margin + 8;
  const qtyX = width - margin - 188;
  const rateX = width - margin - 132;
  const amtRight = width - margin - 8;

  page.drawRectangle({ x: margin, y: y - 6, width: contentW, height: 24, color: rgb(0.95, 0.96, 0.98) });
  if (showSn) page.drawText('S.N.', { x: snX, y: y + 2, size: 7.8, font: bold, color: muted });
  page.drawText('DESCRIPTION', { x: descX, y: y + 2, size: 7.8, font: bold, color: muted });
  page.drawText('QTY', { x: qtyX, y: y + 2, size: 7.8, font: bold, color: muted });
  page.drawText('RATE', { x: rateX, y: y + 2, size: 7.8, font: bold, color: muted });
  page.drawText('AMOUNT', { x: amtRight - bold.widthOfTextAtSize('AMOUNT', 7.8), y: y + 2, size: 7.8, font: bold, color: muted });
  y -= 24;

  // Line items
  (inv.items || []).forEach((item, idx) => {
    const qty = Number(item.qty) || 0;
    const rate = Number(item.rate) || 0;
    const lines = wrapText(safePdfText(item.desc || 'Item'), font, 9, qtyX - descX - 10);
    const titleLine = lines[0] || '';
    const subLines = lines.slice(1);
    const rowH = Math.max(22, 14 + subLines.length * 11.5 + 8);
    if (y - rowH < 185) return;

    if (showSn) page.drawText(String(idx + 1), { x: snX, y: y - 2, size: 8.8, font, color: muted });
    page.drawText(titleLine, { x: descX, y: y - 2, size: 9.2, font: bold, color: ink });
    let sy = y - 13.5;
    for (const sl of subLines) {
      page.drawText(sl, { x: descX, y: sy, size: 8.2, font, color: muted });
      sy -= 11;
    }

    page.drawText(String(qty), { x: qtyX, y: y - 2, size: 9, font, color: ink });
    page.drawText(safePdfText(formatMoney(rate, inv.currency)), { x: rateX, y: y - 2, size: 9, font, color: ink });
    const amtStr = safePdfText(formatMoney(qty * rate, inv.currency));
    page.drawText(amtStr, { x: amtRight - bold.widthOfTextAtSize(amtStr, 9), y: y - 2, size: 9, font: bold, color: ink });

    y -= rowH;
    page.drawLine({ start: { x: margin, y: y + 6 }, end: { x: width - margin, y: y + 6 }, thickness: 0.5, color: rule });
  });

  y -= 10;

  // Totals box (right) + Amount in Words (left)
  const totalsTopY = y;
  const tx = width - margin - 210;
  const drawTotalRow = (label, value, isBold = false) => {
    const f = isBold ? bold : font;
    const sz = isBold ? 11 : 9.2;
    page.drawText(safePdfText(label), { x: tx, y, size: sz, font: f, color: isBold ? ink : muted });
    const v = safePdfText(value);
    page.drawText(v, { x: amtRight - f.widthOfTextAtSize(v, sz), y, size: sz, font: f, color: isBold ? accent : ink });
    y -= isBold ? 20 : 15;
  };

  drawTotalRow('Subtotal', formatMoney(totals.subtotal, inv.currency));
  if (totals.discountAmt > 0) drawTotalRow(`Discount (${inv.discountRate}%)`, `-${formatMoney(totals.discountAmt, inv.currency)}`);
  if (totals.taxAmt > 0) drawTotalRow(`${inv.taxLabel || 'VAT'} (${inv.taxRate}%)`, formatMoney(totals.taxAmt, inv.currency));

  page.drawRectangle({ x: tx - 10, y: y - 6, width: 228, height: 26, color: rgb(0.94, 0.98, 0.96) });
  y += 2;
  drawTotalRow('Grand Total', formatMoney(totals.total, inv.currency), true);

  if (inv.showWords) {
    let wy = totalsTopY - 2;
    page.drawText('AMOUNT IN WORDS', { x: margin, y: wy, size: 7.4, font: bold, color: muted });
    wy -= 12;
    for (const wl of wrapText(safePdfText(amountToWords(totals.total, inv.currency)), font, 8.6, tx - margin - 24)) {
      page.drawText(wl, { x: margin, y: wy, size: 8.6, font, color: ink });
      wy -= 11.5;
    }
    y = Math.min(y, wy);
  }

  // Bottom section: Payment + Notes (left) and Signature (right)
  let ny = Math.min(y - 24, 195);
  const leftMaxW = inv.showSignature ? contentW - 190 : contentW;

  if (inv.paymentDetails?.trim()) {
    page.drawText('PAYMENT DETAILS', { x: margin, y: ny, size: 7.8, font: bold, color: muted });
    ny -= 12;
    for (const l of wrapText(safePdfText(inv.paymentDetails), font, 8.5, leftMaxW)) {
      page.drawText(l, { x: margin, y: ny, size: 8.5, font, color: ink });
      ny -= 11.5;
    }
    ny -= 8;
  }
  if (inv.notes?.trim()) {
    page.drawText('NOTES / TERMS', { x: margin, y: ny, size: 7.8, font: bold, color: muted });
    ny -= 12;
    for (const l of wrapText(safePdfText(inv.notes), font, 8.3, leftMaxW)) {
      page.drawText(l, { x: margin, y: ny, size: 8.3, font, color: muted });
      ny -= 11;
    }
  }

  if (inv.showSignature) {
    const sigX = width - margin - 165;
    const sigLineY = 82;
    const sigImg = await embedDataImage(doc, inv.signatureDataUrl);
    if (sigImg) {
      const scale = Math.min(38 / sigImg.height, 140 / sigImg.width);
      page.drawImage(sigImg, { x: sigX + 12, y: sigLineY + 6, width: sigImg.width * scale, height: sigImg.height * scale });
    }
    page.drawLine({ start: { x: sigX, y: sigLineY }, end: { x: width - margin, y: sigLineY }, thickness: 0.7, color: ink });
    const sLbl = safePdfText(inv.signatureLabel || 'Authorized Signatory');
    page.drawText(sLbl, { x: sigX + (165 - bold.widthOfTextAtSize(sLbl, 8)) / 2, y: sigLineY - 12, size: 8, font: bold, color: ink });
    const bLbl = safePdfText(`For: ${inv.fromName || 'Your Business'}`);
    page.drawText(bLbl, { x: sigX + (165 - font.widthOfTextAtSize(bLbl, 7.3)) / 2, y: sigLineY - 23, size: 7.3, font, color: muted });
  }

  // Footer
  page.drawLine({ start: { x: margin, y: 40 }, end: { x: width - margin, y: 40 }, thickness: 0.5, color: rule });
  page.drawText('Generated locally via invoice.dahalsandesh.com.np - zero uploads, zero watermarks', { x: margin, y: 26, size: 7.2, font, color: muted });

  const bytes = await doc.save();
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${(inv.number || 'invoice').replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
