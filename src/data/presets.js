export const CURRENCIES = [
  { code: 'USD', symbol: '$', label: 'USD ($)' },
  { code: 'EUR', symbol: '€', label: 'EUR (€)' },
  { code: 'GBP', symbol: '£', label: 'GBP (£)' },
  { code: 'CAD', symbol: 'CA$', label: 'CAD (CA$)' },
  { code: 'AUD', symbol: 'A$', label: 'AUD (A$)' },
  { code: 'INR', symbol: '₹', label: 'INR (₹)' },
  { code: 'NPR', symbol: 'NPR ', label: 'NPR' },
];

export const DOC_TYPES = ['TAX INVOICE', 'INVOICE', 'QUOTATION', 'PROFORMA INVOICE', 'ESTIMATE', 'RECEIPT'];

export const PAPER_FORMATS = [
  { id: 'a4', label: 'A4 (210×297 mm)', size: [595.28, 841.89], cssSize: 'A4 portrait', cssMargin: '10mm' },
  { id: 'letter', label: 'US Letter (8.5×11")', size: [612, 792], cssSize: 'letter portrait', cssMargin: '10mm' },
  { id: 'thermal', label: 'Thermal 80mm', size: [226.77, 680], cssSize: '80mm auto', cssMargin: '3mm' },
];

export const TAX_PRESETS = [
  { label: '0%', rate: 0, taxLabel: 'Tax' },
  { label: '5%', rate: 5, taxLabel: 'Tax' },
  { label: '10%', rate: 10, taxLabel: 'GST' },
  { label: '13% VAT', rate: 13, taxLabel: 'VAT' },
  { label: '15%', rate: 15, taxLabel: 'VAT' },
  { label: '20%', rate: 20, taxLabel: 'VAT' },
];

export const ACCENT_SWATCHES = [
  { id: 'emerald', hex: '#047857', label: 'Emerald' },
  { id: 'slate', hex: '#0f172a', label: 'Slate' },
  { id: 'indigo', hex: '#1e3a8a', label: 'Navy' },
  { id: 'amber', hex: '#b45309', label: 'Amber' },
  { id: 'rose', hex: '#be123c', label: 'Burgundy' },
];

export const TEMPLATES = [
  {
    slug: 'nepal-vat-quotation',
    label: 'Nepal VAT / Quote',
    docType: 'QUOTATION',
    title: 'Nepal VAT Invoice & Quotation Template',
    description: 'Proper A4 VAT/PAN Tax Invoice and Quotation template for Nepal businesses — includes PAN/VAT No., 13% VAT, S.N. column, Amount in Words (Lakh/Crore), and Authorized Signatory.',
    taxLabel: 'VAT',
    taxRate: 13,
    currency: 'NPR',
    showSerial: true,
    showWords: true,
    showSignature: true,
    fromTaxLabel: 'PAN / VAT No.',
    toTaxLabel: 'Client PAN / VAT',
    items: [
      { id: '1', desc: 'Full-stack web application design & development\nResponsive UI, backend API, admin dashboard & deployment', qty: 1, rate: 85000 },
      { id: '2', desc: 'Domain setup, SSL, cloud hosting & 6-month support', qty: 1, rate: 15000 },
    ],
    notes: 'Quotation valid for 15 days from issue date.\n50% advance upon confirmation, balance on delivery.',
  },
  {
    slug: 'web-developer',
    label: 'Web Developer',
    title: 'Web Developer Invoice Template',
    description: 'Free invoice template for freelance web developers and software engineers — sprint billing, retainer hours, hosting setup & instant PDF export.',
    taxLabel: 'Tax',
    taxRate: 0,
    currency: 'USD',
    items: [
      { id: '1', desc: 'Frontend & API development (React / Node.js)\nResponsive layouts, state management, integration tests', qty: 40, rate: 95 },
      { id: '2', desc: 'Production deployment & CI/CD configuration\nDomain DNS, SSL, monitoring, handoff docs', qty: 1, rate: 450 },
    ],
    notes: 'Payment due within 14 days of invoice date. Please include invoice number in transfer reference.',
  },
  {
    slug: 'graphic-designer',
    label: 'Graphic Designer',
    title: 'Graphic Designer Invoice Template',
    description: 'Clean printable invoice template for brand designers, illustrators, and UI/UX freelancers with logo upload and PDF download.',
    taxLabel: 'Sales Tax',
    taxRate: 0,
    currency: 'USD',
    items: [
      { id: '1', desc: 'Brand identity system\nPrimary logo, color palette, typography & usage guide', qty: 1, rate: 1800 },
      { id: '2', desc: 'Social media & launch asset kit\n12 editable templates across Instagram & LinkedIn', qty: 1, rate: 550 },
      { id: '3', desc: 'Additional revision round', qty: 2, rate: 85 },
    ],
    notes: 'Final source files released upon receipt of payment. Thank you for collaborating!',
  },
  {
    slug: 'consultant',
    label: 'Consultant',
    title: 'Business Consultant Invoice Template',
    description: 'Minimal consulting & advisory invoice template for retainers, discovery workshops, and strategic audits with net-15/30 terms.',
    taxLabel: 'VAT / Tax',
    taxRate: 0,
    currency: 'USD',
    items: [
      { id: '1', desc: 'Monthly strategy & architecture advisory retainer', qty: 1, rate: 3200 },
      { id: '2', desc: 'Executive discovery workshop (on-site / remote)', qty: 6, rate: 175 },
    ],
    notes: 'Net 30 terms apply. Wire transfer details are listed above.',
  },
  {
    slug: 'photographer',
    label: 'Photographer',
    title: 'Photographer Invoice Template',
    description: 'Easy invoice template for event, product, and portrait photographers covering shoot days, licensing, and editing hours.',
    taxLabel: 'Tax',
    taxRate: 0,
    currency: 'USD',
    items: [
      { id: '1', desc: 'Full-day commercial photography shoot (8 hours)', qty: 1, rate: 1400 },
      { id: '2', desc: 'Color grading, retouching & gallery delivery (60 finals)', qty: 1, rate: 600 },
      { id: '3', desc: 'Commercial web & print usage license (2 years)', qty: 1, rate: 350 },
    ],
    notes: 'High-resolution unwatermarked gallery unlocks immediately upon payment.',
  },
  {
    slug: 'video-editor',
    label: 'Video Editor',
    title: 'Video Editor Invoice Template',
    description: 'Freelance video editing invoice template for YouTube channels, commercials, motion graphics, and color grading projects.',
    taxLabel: 'Tax',
    taxRate: 0,
    currency: 'USD',
    items: [
      { id: '1', desc: 'Long-form edit, pacing, captions & sound mix (15 min)', qty: 2, rate: 420 },
      { id: '2', desc: 'Short-form vertical cutdowns (Reels / Shorts / TikTok)', qty: 6, rate: 65 },
    ],
    notes: 'Includes up to 2 rounds of notes per deliverable. Rush turnaround billed at +25%.',
  },
  {
    slug: 'copywriter',
    label: 'Copywriter',
    title: 'Copywriter Invoice Template',
    description: 'Simple invoice template for freelance copywriters, SEO content writers, and email marketers with word-count or flat-fee billing.',
    taxLabel: 'Tax',
    taxRate: 0,
    currency: 'USD',
    items: [
      { id: '1', desc: 'Landing page & conversion copy rewrite (5 sections)', qty: 1, rate: 950 },
      { id: '2', desc: 'Long-form SEO guide (2,000+ words, research included)', qty: 2, rate: 380 },
    ],
    notes: 'Thank you for your business — please remit via ACH, Wise, or wire.',
  },
  {
    slug: 'contractor',
    label: 'Contractor',
    title: 'Independent Contractor Invoice Template',
    description: 'Clean US 1099 and international independent contractor invoice template with day rates, reimbursable expenses, and instant PDF.',
    taxLabel: 'Tax',
    taxRate: 0,
    currency: 'USD',
    items: [
      { id: '1', desc: 'Independent contracting services (Week 1–2)', qty: 80, rate: 75 },
      { id: '2', desc: 'Approved reimbursable travel & software expenses', qty: 1, rate: 180 },
    ],
    notes: 'Independent contractor (W-9 / W-8BEN on file). Remit within 15 days.',
  },
];

export const RATE_COUNTRIES = [
  {
    slug: 'us',
    name: 'United States (1099)',
    currency: 'USD',
    targetNet: 95000,
    taxPct: 28,
    monthlyExpenses: 650,
    billableHoursPerWeek: 28,
    weeksOff: 4,
    healthMonthly: 550,
    note: 'Includes typical federal + state + self-employment (15.3%) tax planning buffer. Estimate only.',
  },
  {
    slug: 'uk',
    name: 'United Kingdom (Sole Trader)',
    currency: 'GBP',
    targetNet: 58000,
    taxPct: 26,
    monthlyExpenses: 400,
    billableHoursPerWeek: 28,
    weeksOff: 5,
    healthMonthly: 120,
    note: 'Rough planning buffer for Income Tax & Class 2/4 National Insurance. Estimate only.',
  },
  {
    slug: 'canada',
    name: 'Canada (Sole Prop / Inc.)',
    currency: 'CAD',
    targetNet: 95000,
    taxPct: 27,
    monthlyExpenses: 500,
    billableHoursPerWeek: 28,
    weeksOff: 4,
    healthMonthly: 220,
    note: 'Rough buffer for Federal/Provincial tax + CPP contributions. Estimate only.',
  },
  {
    slug: 'australia',
    name: 'Australia (ABN)',
    currency: 'AUD',
    targetNet: 105000,
    taxPct: 29,
    monthlyExpenses: 520,
    billableHoursPerWeek: 28,
    weeksOff: 4,
    healthMonthly: 240,
    note: 'Includes planning buffer for income tax & personal super contribution (~11.5%). Estimate only.',
  },
  {
    slug: 'eu',
    name: 'European Union (Freelance)',
    currency: 'EUR',
    targetNet: 65000,
    taxPct: 33,
    monthlyExpenses: 480,
    billableHoursPerWeek: 27,
    weeksOff: 6,
    healthMonthly: 380,
    note: 'Blended EU freelance tax + social contribution planning estimate (varies strongly by country).',
  },
];

export function formatMoney(amount, currencyCode = 'USD') {
  const cur = CURRENCIES.find((c) => c.code === currencyCode) || CURRENCIES[0];
  const n = Number(amount) || 0;
  const locale = currencyCode === 'NPR' || currencyCode === 'INR' ? 'en-IN' : 'en-US';
  const formatted = n.toLocaleString(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${cur.symbol}${formatted}`;
}
