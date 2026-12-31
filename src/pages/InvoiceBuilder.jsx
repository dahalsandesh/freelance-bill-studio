import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BookmarkPlus, Copy, Download, Eye, History, PenLine, Plus, Printer, RotateCcw, Trash2, Upload, UserPlus } from 'lucide-react';
import { ACCENT_SWATCHES, CURRENCIES, DOC_TYPES, PAPER_FORMATS, TAX_PRESETS, TEMPLATES, formatMoney } from '../data/presets.js';
import { amountToWords, calcInvoiceTotals } from '../lib/calc.js';
import FaqSection from '../components/FaqSection.jsx';

const STORAGE_KEY = 'fbs_invoice_draft_v2';
const CLIENTS_KEY = 'fbs_clients_v1';
const HISTORY_KEY = 'fbs_history_v1';

const INVOICE_FAQS = [
  {
    q: 'Are my invoices, PAN/VAT, logo, or signature uploaded anywhere?',
    a: 'No. Everything stays strictly inside your browser using localStorage. Both vector PDF export and printing run 100% locally with zero servers or watermarks.',
  },
  {
    q: 'How do I print a proper A4 / Letter invoice instead of a small receipt?',
    a: 'Keep Paper Format set to A4 (210×297 mm) or US Letter. Clicking Print applies full-width @page CSS automatically (and hides all editor buttons). Switch to Thermal 80mm only when printing on a receipt roll.',
  },
  {
    q: 'Does it support Nepal VAT Invoices & Quotations?',
    a: 'Yes. Select the "Nepal VAT / Quote" template for NPR currency, Indian/South Asian number grouping (1,00,000.00), PAN / VAT No. fields, 13% VAT preset, S.N. column, Amount in Words (Lakh/Crore), and Authorized Signatory.',
  },
];

function todayIso(addDays = 0) {
  const d = new Date(Date.now() + addDays * 86400_000);
  return d.toISOString().slice(0, 10);
}

function makeDefault(template = TEMPLATES[0]) {
  return {
    docType: template.docType || 'TAX INVOICE',
    paperFormat: 'a4',
    number: template.docType === 'QUOTATION' ? 'QT-1001' : 'INV-1001',
    poRef: '',
    issueDate: todayIso(0),
    dueDate: todayIso(15),
    currency: template.currency || 'USD',
    accent: '#047857',
    logoDataUrl: '',
    logoSize: 48,
    fromName: template.currency === 'NPR' ? 'Everest Digital Labs Pvt. Ltd.' : 'Northstar Studio LLC',
    fromTagline: template.currency === 'NPR' ? 'Software & IT Consulting' : '',
    fromTaxLabel: template.fromTaxLabel || 'PAN / VAT No.',
    fromTaxId: '',
    fromDetails: template.currency === 'NPR'
      ? 'Kathmandu, Nepal\nhello@yourcompany.com.np · +977-9800000000'
      : '142 Market St, Austin, TX 78701\nhello@northstarstudio.example',
    toName: template.currency === 'NPR' ? 'Himalayan Retail Pvt. Ltd.' : 'Harborview Retail Co.',
    toTaxLabel: template.toTaxLabel || 'Client PAN / VAT',
    toTaxId: '',
    toDetails: template.currency === 'NPR' ? 'Lalitpur, Nepal\naccounts@client.com.np' : 'Accounts Payable\nap@harborview.example',
    items: template.items.map((it) => ({ ...it })),
    discountRate: 0,
    taxLabel: template.taxLabel || 'VAT',
    taxRate: template.taxRate ?? 0,
    showSerial: Boolean(template.showSerial),
    showWords: Boolean(template.showWords),
    showSignature: Boolean(template.showSignature),
    signatureLabel: 'Authorized Signatory',
    signatureDataUrl: '',
    paymentDetails: template.currency === 'NPR'
      ? 'Bank Transfer / eSewa / Fonepay\nBank: Global IME Bank · A/C: 0000000000000\nAccount Name: Everest Digital Labs Pvt. Ltd.'
      : 'ACH / Wire Transfer\nRouting: 021000021 · Account: 000123456789\nReference: Invoice number',
    notes: template.notes || 'Payment due within 15 days. Thank you for your business.',
  };
}

export default function InvoiceBuilder() {
  const { slug } = useParams();
  const activeTemplate = useMemo(
    () => TEMPLATES.find((t) => t.slug === slug) || null,
    [slug],
  );

  const [inv, setInv] = useState(() => {
    if (activeTemplate) return makeDefault(activeTemplate);
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('fbs_invoice_draft_v1');
      if (raw) return { ...makeDefault(TEMPLATES[1]), ...JSON.parse(raw) };
    } catch { /* ignore */ }
    return makeDefault(TEMPLATES[1]);
  });
  const [mobileView, setMobileView] = useState('edit');
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [clients, setClients] = useState(() => {
    try { return JSON.parse(localStorage.getItem(CLIENTS_KEY) || '[]'); } catch { return []; }
  });
  const [history, setHistory] = useState(() => {
    try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]'); } catch { return []; }
  });

  // Dynamic @page size rule so window.print() matches A4 / Letter / Thermal 80mm cleanly
  useEffect(() => {
    const fmt = PAPER_FORMATS.find((p) => p.id === inv.paperFormat) || PAPER_FORMATS[0];
    let st = document.getElementById('fbs-dynamic-page');
    if (!st) {
      st = document.createElement('style');
      st.id = 'fbs-dynamic-page';
      document.head.appendChild(st);
    }
    st.textContent = `@media print { @page { size: ${fmt.cssSize}; margin: ${fmt.cssMargin}; } }`;
    return () => {
      const node = document.getElementById('fbs-dynamic-page');
      if (node) node.remove();
    };
  }, [inv.paperFormat]);

  useEffect(() => {
    try { localStorage.setItem(CLIENTS_KEY, JSON.stringify(clients)); } catch { /* ignore */ }
  }, [clients]);

  useEffect(() => {
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(history)); } catch { /* ignore */ }
  }, [history]);

  useEffect(() => {
    if (activeTemplate) {
      document.title = `${activeTemplate.title} — Freelance Bill Studio`;
      setInv((prev) => ({
        ...prev,
        docType: activeTemplate.docType || prev.docType,
        currency: activeTemplate.currency,
        taxLabel: activeTemplate.taxLabel,
        taxRate: activeTemplate.taxRate,
        showSerial: Boolean(activeTemplate.showSerial ?? prev.showSerial),
        showWords: Boolean(activeTemplate.showWords ?? prev.showWords),
        showSignature: Boolean(activeTemplate.showSignature ?? prev.showSignature),
        fromTaxLabel: activeTemplate.fromTaxLabel || prev.fromTaxLabel,
        toTaxLabel: activeTemplate.toTaxLabel || prev.toTaxLabel,
        items: activeTemplate.items.map((it) => ({ ...it })),
        notes: activeTemplate.notes,
      }));
    } else {
      document.title = 'Free A4 Invoice, Tax Invoice & Quotation PDF Generator — Freelance Bill Studio';
    }
  }, [activeTemplate]);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(inv)); } catch { /* ignore */ }
  }, [inv]);

  const totals = useMemo(
    () => calcInvoiceTotals(inv.items, inv.discountRate, inv.taxRate),
    [inv.items, inv.discountRate, inv.taxRate],
  );
  const words = useMemo(() => amountToWords(totals.total, inv.currency), [totals.total, inv.currency]);
  const isQuote = inv.docType === 'QUOTATION' || inv.docType === 'ESTIMATE';
  const isThermal = inv.paperFormat === 'thermal';

  const flash = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2400);
  };

  const setField = (k, v) => setInv((prev) => ({ ...prev, [k]: v }));

  const saveClient = () => {
    const name = String(inv.toName || '').trim();
    if (!name) return;
    setClients((prev) => {
      const rest = prev.filter((c) => c.name.toLowerCase() !== name.toLowerCase());
      return [{ name, taxId: inv.toTaxId || '', details: inv.toDetails || '' }, ...rest].slice(0, 25);
    });
    flash(`Saved client "${name}" locally.`);
  };

  const saveSnapshot = () => {
    const snap = {
      id: `${inv.number}-${Date.now()}`,
      number: inv.number,
      docType: inv.docType,
      client: inv.toName || 'Client',
      total: totals.total,
      currency: inv.currency,
      status: 'Draft',
      savedAt: new Date().toISOString().slice(0, 10),
      data: inv,
    };
    setHistory((prev) => [snap, ...prev].slice(0, 40));
    flash(`Saved ${inv.number} to local History.`);
  };

  const cycleStatus = (id) => {
    const order = ['Draft', 'Sent', 'Paid'];
    setHistory((prev) =>
      prev.map((h) => (h.id === id ? { ...h, status: order[(order.indexOf(h.status) + 1) % order.length] } : h)),
    );
  };

  const updateItem = (id, key, val) => {
    setInv((prev) => ({
      ...prev,
      items: prev.items.map((it) => (it.id === id ? { ...it, [key]: val } : it)),
    }));
  };

  const addItem = () => {
    setInv((prev) => ({
      ...prev,
      items: [...prev.items, { id: String(Date.now()), desc: '', qty: 1, rate: 0 }],
    }));
  };

  const removeItem = (id) => {
    setInv((prev) => ({
      ...prev,
      items: prev.items.length > 1 ? prev.items.filter((it) => it.id !== id) : prev.items,
    }));
  };

  const handleImageUpload = (field) => (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!/^image\/(png|jpeg|jpg)$/.test(file.type)) {
      flash('Please upload a PNG or JPG image.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setField(field, String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const nextNumber = () => {
    const m = String(inv.number || 'INV-1001').match(/^(.*?)(\d+)$/);
    if (m) {
      const next = String(Number(m[2]) + 1).padStart(m[2].length, '0');
      setField('number', `${m[1]}${next}`);
      flash(`Incremented to ${m[1]}${next}`);
    }
  };

  const handlePdf = async () => {
    setExporting(true);
    try {
      const { downloadInvoicePdf } = await import('../lib/invoicePdf.js');
      await downloadInvoicePdf(inv, totals);
      flash(`${inv.paperFormat.toUpperCase()} PDF downloaded — 100% browser-local.`);
    } catch (err) {
      flash(err.message || 'Could not generate PDF.');
    }
    setExporting(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="no-print flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#047857]">
            A4 / Letter / 80mm · PAN &amp; VAT Ready · Zero Watermarks
          </p>
          <h1 className="font-serif-display mt-1 text-3xl text-[#0f172a] sm:text-4xl">
            {activeTemplate ? activeTemplate.title : 'Free Invoice, VAT & Quotation Generator'}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[#64748b]">
            {activeTemplate
              ? activeTemplate.description
              : 'Draft proper A4 tax invoices, quotations, and receipts with company logo, PAN/VAT numbers, 13% VAT, amount in words, and authorized signature.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setDrawerOpen((v) => !v)} className="inline-flex items-center gap-1.5 rounded-full border border-[#0f172a]/15 bg-white px-3.5 py-2 text-xs font-semibold text-[#0f172a] hover:bg-[#f1f5f9]">
            <History size={14} /> History ({history.length})
          </button>
          <button type="button" onClick={saveSnapshot} className="inline-flex items-center gap-1.5 rounded-full border border-[#0f172a]/15 bg-white px-3.5 py-2 text-xs font-semibold text-[#0f172a] hover:bg-[#f1f5f9]">
            <BookmarkPlus size={14} /> Save Draft
          </button>
          <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-full border border-[#0f172a]/15 bg-white px-4 py-2 text-xs font-semibold text-[#0f172a] hover:bg-[#f1f5f9]">
            <Printer size={14} /> Print ({inv.paperFormat.toUpperCase()})
          </button>
          <button type="button" onClick={handlePdf} disabled={exporting} className="inline-flex items-center gap-1.5 rounded-full bg-[#047857] px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#065f46] disabled:opacity-60">
            <Download size={14} /> {exporting ? 'Generating…' : 'Download PDF'}
          </button>
        </div>
      </div>

      {/* Template pills */}
      <div className="no-print no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-1">
        <span className="shrink-0 pr-1 text-[11px] font-semibold text-[#64748b]">Templates:</span>
        {TEMPLATES.map((t) => (
          <Link
            key={t.slug}
            to={`/invoice-template/${t.slug}`}
            className={`shrink-0 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium transition ${
              slug === t.slug
                ? 'border-[#0f172a] bg-[#0f172a] text-white'
                : 'border-[#0f172a]/12 bg-white text-[#334155] hover:border-[#047857] hover:text-[#047857]'
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {toast && (
        <div className="no-print rounded-xl bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">
          {toast}
        </div>
      )}

      {/* History drawer */}
      {drawerOpen && (
        <div className="no-print rounded-2xl border border-[#0f172a]/10 bg-white p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#0f172a]">Saved Invoices / Quotes (browser-local)</span>
            <button type="button" onClick={() => setDrawerOpen(false)} className="text-xs font-semibold text-[#64748b]">Close</button>
          </div>
          {history.length === 0 ? (
            <p className="text-xs text-[#64748b]">No saved drafts yet. Click <strong>Save Draft</strong> above to store quotes or invoices and track Draft / Sent / Paid.</p>
          ) : (
            <div className="divide-y divide-[#0f172a]/8 text-xs">
              {history.map((h) => (
                <div key={h.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <div>
                    <span className="font-mono-num font-bold text-[#0f172a]">{h.number}</span>
                    <span className="mx-2 text-[#cbd5e1]">·</span>
                    <span className="font-medium text-[#334155]">{h.client}</span>
                    <span className="ml-2 text-[11px] text-[#94a3b8]">{h.savedAt}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-num font-bold text-[#0f172a]">{formatMoney(h.total, h.currency)}</span>
                    <button type="button" onClick={() => cycleStatus(h.id)} className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${h.status === 'Paid' ? 'bg-emerald-100 text-emerald-800' : h.status === 'Sent' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-700'}`}>
                      {h.status}
                    </button>
                    <button type="button" onClick={() => { setInv({ ...makeDefault(TEMPLATES[1]), ...h.data }); setDrawerOpen(false); flash(`Loaded ${h.number}`); }} className="rounded border border-[#0f172a]/15 px-2 py-0.5 text-[10px] font-semibold hover:bg-slate-50">Load</button>
                    <button type="button" onClick={() => setHistory((prev) => prev.filter((x) => x.id !== h.id))} className="text-rose-500"><Trash2 size={13} /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Mobile Edit / Preview Toggle */}
      <div className="no-print grid grid-cols-2 rounded-xl bg-[#e7e5dd] p-1 text-xs font-bold lg:hidden">
        <button type="button" onClick={() => setMobileView('edit')} className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 ${mobileView === 'edit' ? 'bg-white text-[#0f172a] shadow-sm' : 'text-[#64748b]'}`}>
          <PenLine size={13} /> Edit Fields
        </button>
        <button type="button" onClick={() => setMobileView('preview')} className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 ${mobileView === 'preview' ? 'bg-white text-[#0f172a] shadow-sm' : 'text-[#64748b]'}`}>
          <Eye size={13} /> Live Preview
        </button>
      </div>

      {/* Main Split Workspace */}
      <div className="print-layout grid items-start gap-6 lg:grid-cols-12">
        {/* LEFT: Editor */}
        <div className={`no-print min-w-0 space-y-5 rounded-2xl border border-[#0f172a]/10 bg-white p-4 sm:p-6 lg:col-span-5 ${mobileView === 'preview' ? 'hidden lg:block' : 'block'}`}>
          {/* Doc type + Paper Format + Currency */}
          <div className="grid min-w-0 grid-cols-1 gap-2.5 sm:grid-cols-3">
            <label className="min-w-0 text-[11px] font-semibold text-[#475569]">
              Document Type
              <select value={inv.docType} onChange={(e) => setField('docType', e.target.value)} className="mt-1 h-9 w-full min-w-0 rounded-lg border border-[#0f172a]/15 bg-[#f8fafc] px-2 text-base sm:text-xs">
                {DOC_TYPES.map((dt) => <option key={dt} value={dt}>{dt}</option>)}
              </select>
            </label>
            <label className="min-w-0 text-[11px] font-semibold text-[#475569]">
              Paper / Print Size
              <select value={inv.paperFormat} onChange={(e) => setField('paperFormat', e.target.value)} className="mt-1 h-9 w-full min-w-0 rounded-lg border border-[#0f172a]/15 bg-[#f8fafc] px-2 text-base sm:text-xs">
                {PAPER_FORMATS.map((pf) => <option key={pf.id} value={pf.id}>{pf.label}</option>)}
              </select>
            </label>
            <label className="min-w-0 text-[11px] font-semibold text-[#475569]">
              Currency
              <select value={inv.currency} onChange={(e) => setField('currency', e.target.value)} className="mt-1 h-9 w-full min-w-0 rounded-lg border border-[#0f172a]/15 bg-[#f8fafc] px-2 text-base sm:text-xs">
                {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
              </select>
            </label>
          </div>

          {/* Color, Logo upload & size */}
          <div className="space-y-2.5 border-y border-[#0f172a]/8 py-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                <span className="mr-1 text-[11px] font-semibold text-[#475569]">Color:</span>
                {ACCENT_SWATCHES.map((s) => (
                  <button key={s.id} type="button" title={s.label} onClick={() => setField('accent', s.hex)} className={`h-5 w-5 rounded-full transition ${inv.accent === s.hex ? 'ring-2 ring-[#0f172a] ring-offset-2' : 'opacity-80 hover:opacity-100'}`} style={{ backgroundColor: s.hex }} />
                ))}
              </div>
              <div className="flex items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#0f172a]/15 bg-[#f8fafc] px-2.5 py-1 text-[11px] font-semibold text-[#334155] hover:bg-[#f1f5f9]">
                  <Upload size={12} /> Company Logo
                  <input type="file" accept="image/png,image/jpeg" onChange={handleImageUpload('logoDataUrl')} className="hidden" />
                </label>
                {inv.logoDataUrl && <button type="button" onClick={() => setField('logoDataUrl', '')} className="text-[11px] font-medium text-rose-600">Remove</button>}
              </div>
            </div>
            {inv.logoDataUrl && (
              <label className="flex items-center gap-2 text-[11px] text-[#64748b]">
                Logo size
                <input type="range" min="28" max="76" value={inv.logoSize || 48} onChange={(e) => setField('logoSize', Number(e.target.value))} className="flex-1 accent-[#047857]" />
              </label>
            )}
          </div>

          {/* Invoice #, Ref & Dates */}
          <div className="grid min-w-0 grid-cols-2 gap-2.5">
            <label className="min-w-0 text-[11px] font-semibold text-[#475569]">
              <span className="flex items-center justify-between">
                Number
                <button type="button" onClick={nextNumber} title="Increment number" className="text-[#047857]"><Copy size={11} /></button>
              </span>
              <input value={inv.number} onChange={(e) => setField('number', e.target.value)} className="mt-1 h-9 w-full min-w-0 rounded-lg border border-[#0f172a]/15 px-2.5 font-mono-num text-base sm:text-xs" />
            </label>
            <label className="min-w-0 text-[11px] font-semibold text-[#475569]">
              PO / Ref # (optional)
              <input value={inv.poRef} onChange={(e) => setField('poRef', e.target.value)} placeholder="e.g. PO-2026-09" className="mt-1 h-9 w-full min-w-0 rounded-lg border border-[#0f172a]/15 px-2.5 font-mono-num text-base sm:text-xs" />
            </label>
            <label className="min-w-0 text-[11px] font-semibold text-[#475569]">
              Issued Date
              <input type="date" value={inv.issueDate} onChange={(e) => setField('issueDate', e.target.value)} className="mt-1 h-9 w-full min-w-0 rounded-lg border border-[#0f172a]/15 px-2 text-sm sm:text-[11px]" />
            </label>
            <label className="min-w-0 text-[11px] font-semibold text-[#475569]">
              {isQuote ? 'Valid Until' : 'Due Date'}
              <input type="date" value={inv.dueDate} onChange={(e) => setField('dueDate', e.target.value)} className="mt-1 h-9 w-full min-w-0 rounded-lg border border-[#0f172a]/15 px-2 text-sm sm:text-[11px]" />
            </label>
            <div className="col-span-2 flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-semibold text-[#94a3b8]">Terms:</span>
              {[['Due on receipt', 0], ['Net 7', 7], ['Net 15', 15], ['Net 30', 30]].map(([lbl, days]) => (
                <button
                  key={lbl}
                  type="button"
                  onClick={() => {
                    const base = new Date(`${inv.issueDate || todayIso(0)}T00:00:00`);
                    base.setDate(base.getDate() + days);
                    setField('dueDate', base.toISOString().slice(0, 10));
                  }}
                  className="rounded-full border border-[#0f172a]/12 bg-[#f8fafc] px-2 py-0.5 text-[10px] font-semibold text-[#475569] hover:border-[#047857] hover:text-[#047857]"
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          {/* From (Company + PAN/VAT) / Bill To (Client + PAN/VAT) */}
          <div className="grid min-w-0 gap-3 sm:grid-cols-2">
            <div className="min-w-0 space-y-1.5">
              <label className="block text-[11px] font-semibold text-[#475569]">From (Your Company)</label>
              <input value={inv.fromName} onChange={(e) => setField('fromName', e.target.value)} placeholder="Company name" className="h-9 w-full min-w-0 rounded-lg border border-[#0f172a]/15 px-2.5 text-base font-medium sm:text-xs" />
              <input value={inv.fromTagline} onChange={(e) => setField('fromTagline', e.target.value)} placeholder="Tagline / subtitle (optional)" className="h-8 w-full min-w-0 rounded-lg border border-[#0f172a]/12 px-2.5 text-base sm:text-[11px]" />
              <div className="grid grid-cols-5 gap-1">
                <input value={inv.fromTaxLabel} onChange={(e) => setField('fromTaxLabel', e.target.value)} aria-label="Tax ID Label" className="col-span-2 h-8 min-w-0 rounded-lg border border-[#0f172a]/12 bg-[#f8fafc] px-1.5 text-[10px] font-semibold" />
                <input value={inv.fromTaxId} onChange={(e) => setField('fromTaxId', e.target.value)} placeholder="e.g. 601234567" className="col-span-3 h-8 min-w-0 rounded-lg border border-[#0f172a]/15 px-2 font-mono-num text-base sm:text-[11px]" />
              </div>
              <textarea rows={3} value={inv.fromDetails} onChange={(e) => setField('fromDetails', e.target.value)} placeholder="Address, email, phone" className="min-h-[74px] w-full min-w-0 resize-y rounded-lg border border-[#0f172a]/15 p-2 text-base leading-relaxed sm:text-[11.5px]" />
            </div>

            <div className="min-w-0 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-semibold text-[#475569]">{isQuote ? 'Prepared For' : 'Bill To (Client)'}</label>
                <button type="button" onClick={saveClient} className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#047857] hover:underline">
                  <UserPlus size={11} /> Save client
                </button>
              </div>
              {clients.length > 0 && (
                <select
                  defaultValue=""
                  onChange={(e) => {
                    const c = clients.find((x) => x.name === e.target.value);
                    if (c) setInv((prev) => ({ ...prev, toName: c.name, toTaxId: c.taxId || '', toDetails: c.details }));
                  }}
                  className="h-8 w-full min-w-0 rounded-lg border border-[#0f172a]/12 bg-[#f8fafc] px-2 text-[11px]"
                >
                  <option value="">Load saved client…</option>
                  {clients.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
                </select>
              )}
              <input value={inv.toName} onChange={(e) => setField('toName', e.target.value)} placeholder="Client company" className="h-9 w-full min-w-0 rounded-lg border border-[#0f172a]/15 px-2.5 text-base font-medium sm:text-xs" />
              <div className="grid grid-cols-5 gap-1">
                <input value={inv.toTaxLabel} onChange={(e) => setField('toTaxLabel', e.target.value)} aria-label="Client Tax ID Label" className="col-span-2 h-8 min-w-0 rounded-lg border border-[#0f172a]/12 bg-[#f8fafc] px-1.5 text-[10px] font-semibold" />
                <input value={inv.toTaxId} onChange={(e) => setField('toTaxId', e.target.value)} placeholder="Client PAN / VAT" className="col-span-3 h-8 min-w-0 rounded-lg border border-[#0f172a]/15 px-2 font-mono-num text-base sm:text-[11px]" />
              </div>
              <textarea rows={3} value={inv.toDetails} onChange={(e) => setField('toDetails', e.target.value)} placeholder="Address / phone / email" className="min-h-[74px] w-full min-w-0 resize-y rounded-lg border border-[#0f172a]/15 p-2 text-base leading-relaxed sm:text-[11.5px]" />
            </div>
          </div>

          {/* Line Items */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#475569]">Line Items</span>
              <button type="button" onClick={addItem} className="inline-flex items-center gap-1 rounded-full bg-[#0f172a] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#1e293b]">
                <Plus size={11} /> Add line
              </button>
            </div>
            {inv.items.map((it) => (
              <div key={it.id} className="space-y-1.5 rounded-xl border border-[#0f172a]/10 bg-[#f8fafc] p-2.5">
                <textarea rows={2} value={it.desc} onChange={(e) => updateItem(it.id, 'desc', e.target.value)} placeholder="Item or service description" className="w-full rounded-lg border border-[#0f172a]/10 bg-white p-2 text-base sm:text-xs" />
                <div className="flex flex-wrap items-center gap-2">
                  <input type="number" min="0" step="any" value={it.qty} onChange={(e) => updateItem(it.id, 'qty', e.target.value)} placeholder="Qty" className="h-8 w-16 min-w-0 rounded-lg border border-[#0f172a]/12 bg-white px-2 font-mono-num text-base sm:w-20 sm:text-xs" />
                  <span className="text-xs text-[#94a3b8]">×</span>
                  <input type="number" min="0" step="any" value={it.rate} onChange={(e) => updateItem(it.id, 'rate', e.target.value)} placeholder="Rate" className="h-8 min-w-0 flex-1 rounded-lg border border-[#0f172a]/12 bg-white px-2 font-mono-num text-base sm:text-xs" />
                  <span className="font-mono-num text-xs font-semibold text-[#0f172a]">{formatMoney((Number(it.qty) || 0) * (Number(it.rate) || 0), inv.currency)}</span>
                  <button type="button" onClick={() => removeItem(it.id)} className="rounded p-1 text-[#94a3b8] hover:bg-rose-50 hover:text-rose-600" aria-label="Remove item"><Trash2 size={13} /></button>
                </div>
              </div>
            ))}
          </div>

          {/* Discount & Tax + Quick VAT Presets */}
          <div className="space-y-2">
            <div className="grid grid-cols-3 gap-2.5">
              <label className="text-[11px] font-semibold text-[#475569]">
                Discount %
                <input type="number" min="0" max="100" step="any" value={inv.discountRate} onChange={(e) => setField('discountRate', e.target.value)} className="mt-1 h-9 w-full rounded-lg border border-[#0f172a]/15 px-2.5 font-mono-num text-base sm:text-xs" />
              </label>
              <label className="text-[11px] font-semibold text-[#475569]">
                Tax Label
                <input value={inv.taxLabel} onChange={(e) => setField('taxLabel', e.target.value)} className="mt-1 h-9 w-full rounded-lg border border-[#0f172a]/15 px-2.5 text-base sm:text-xs" />
              </label>
              <label className="text-[11px] font-semibold text-[#475569]">
                Tax %
                <input type="number" min="0" max="60" step="any" value={inv.taxRate} onChange={(e) => setField('taxRate', e.target.value)} className="mt-1 h-9 w-full rounded-lg border border-[#0f172a]/15 px-2.5 font-mono-num text-base sm:text-xs" />
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-[10px] font-semibold text-[#94a3b8]">Presets:</span>
              {TAX_PRESETS.map((tp) => (
                <button key={tp.label} type="button" onClick={() => setInv((prev) => ({ ...prev, taxRate: tp.rate, taxLabel: tp.taxLabel }))} className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${Number(inv.taxRate) === tp.rate ? 'border-[#047857] bg-emerald-50 text-[#047857]' : 'border-[#0f172a]/12 bg-[#f8fafc] text-[#475569]'}`}>
                  {tp.label}
                </button>
              ))}
            </div>
          </div>

          {/* Display Toggles & Signature */}
          <div className="space-y-2 rounded-xl border border-[#0f172a]/8 bg-[#f8fafc] p-3 text-xs">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748b]">Layout Options</div>
            <div className="flex flex-wrap gap-x-4 gap-y-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-[#334155]">
                <input type="checkbox" checked={Boolean(inv.showSerial)} onChange={(e) => setField('showSerial', e.target.checked)} className="accent-[#047857]" /> S.N. column
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-[#334155]">
                <input type="checkbox" checked={Boolean(inv.showWords)} onChange={(e) => setField('showWords', e.target.checked)} className="accent-[#047857]" /> Amount in words
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-[#334155]">
                <input type="checkbox" checked={Boolean(inv.showSignature)} onChange={(e) => setField('showSignature', e.target.checked)} className="accent-[#047857]" /> Signature box
              </label>
            </div>
            {inv.showSignature && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <input value={inv.signatureLabel} onChange={(e) => setField('signatureLabel', e.target.value)} placeholder="Authorized Signatory" className="h-8 min-w-0 flex-1 rounded-lg border border-[#0f172a]/12 bg-white px-2 text-base sm:text-[11px]" />
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#0f172a]/12 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#334155]">
                  <Upload size={11} /> Sign Image
                  <input type="file" accept="image/png,image/jpeg" onChange={handleImageUpload('signatureDataUrl')} className="hidden" />
                </label>
                {inv.signatureDataUrl && <button type="button" onClick={() => setField('signatureDataUrl', '')} className="text-[11px] text-rose-600">Clear</button>}
              </div>
            )}
          </div>

          {/* Payment & Notes */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <label className="text-[11px] font-semibold text-[#475569]">Payment Instructions</label>
              <div className="flex flex-wrap gap-1">
                {[
                  ['eSewa/Bank', 'Bank Transfer / eSewa / Fonepay\nBank: Your Bank · A/C: 0000000000\nAccount Name: Your Company Pvt. Ltd.'],
                  ['ACH', 'ACH / Bank Transfer\nRouting: 000000000 · Account: 0000000000\nReference: Invoice number'],
                  ['Zelle', 'Zelle: you@yourdomain.com\nMemo: Invoice number'],
                  ['Wise', 'Wise Tag / Email: you@yourdomain.com\nReference: Invoice number'],
                ].map(([lbl, text]) => (
                  <button key={lbl} type="button" onClick={() => setField('paymentDetails', text)} className="rounded-full border border-[#0f172a]/12 bg-[#f8fafc] px-2 py-0.5 text-[10px] font-semibold text-[#475569] hover:border-[#047857] hover:text-[#047857]">
                    {lbl}
                  </button>
                ))}
              </div>
            </div>
            <textarea rows={3} value={inv.paymentDetails} onChange={(e) => setField('paymentDetails', e.target.value)} className="min-h-[76px] w-full resize-y rounded-lg border border-[#0f172a]/15 p-2 text-base leading-relaxed sm:text-[11.5px]" />
          </div>
          <label className="block text-[11px] font-semibold text-[#475569]">
            Notes / Terms
            <textarea rows={3} value={inv.notes} onChange={(e) => setField('notes', e.target.value)} className="mt-1 min-h-[68px] w-full resize-y rounded-lg border border-[#0f172a]/15 p-2 text-base leading-relaxed sm:text-[11.5px]" />
          </label>

          <button type="button" onClick={() => setInv(makeDefault(activeTemplate || TEMPLATES[0]))} className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#64748b] hover:text-rose-600">
            <RotateCcw size={12} /> Reset draft
          </button>
        </div>

        {/* RIGHT: Live Paper Preview (A4 / Letter / Thermal 80mm) */}
        <div className={`print-col lg:col-span-7 ${mobileView === 'edit' ? 'hidden lg:block' : 'block'}`}>
          <div className={`print-sheet paper-shadow overflow-hidden rounded-2xl border border-[#0f172a]/10 bg-white ${isThermal ? 'print-sheet-thermal mx-auto max-w-[300px]' : ''}`}>
            <div className="h-2 w-full" style={{ backgroundColor: inv.accent }} />
            <div className={`print-body ${isThermal ? 'space-y-4 p-4 text-[11px]' : 'space-y-6 p-6 sm:p-10'}`}>
              {/* Top row */}
              <div className={`${isThermal ? 'text-center' : 'flex flex-wrap items-start justify-between gap-4'} border-b border-[#0f172a]/10 pb-5`}>
                <div className={`${isThermal ? 'flex flex-col items-center gap-1' : 'flex items-start gap-3'}`}>
                  {inv.logoDataUrl && (
                    <img src={inv.logoDataUrl} alt="Company logo" style={{ height: `${inv.logoSize || 48}px` }} className="w-auto max-w-[140px] object-contain" />
                  )}
                  <div>
                    <div className={`${isThermal ? 'text-base' : 'text-lg'} font-bold text-[#0f172a]`}>{inv.fromName || 'Your Business'}</div>
                    {inv.fromTagline && <div className="text-[11px] font-semibold" style={{ color: inv.accent }}>{inv.fromTagline}</div>}
                    {inv.fromTaxId && (
                      <div className="font-mono-num mt-0.5 text-[11px] font-bold text-[#0f172a]">
                        {inv.fromTaxLabel || 'PAN / VAT No.'}: {inv.fromTaxId}
                      </div>
                    )}
                    <p className="mt-1 whitespace-pre-wrap text-[11px] leading-relaxed text-[#64748b]">{inv.fromDetails}</p>
                  </div>
                </div>
                <div className={`${isThermal ? 'mt-2 border-t border-dashed border-[#cbd5e1] pt-2 text-center' : 'text-right'}`}>
                  <div className={`${isThermal ? 'text-base' : inv.docType.length > 13 ? 'text-xl' : 'text-2xl'} font-extrabold tracking-tight`} style={{ color: inv.accent }}>{inv.docType}</div>
                  <div className="font-mono-num mt-0.5 text-xs text-[#64748b]"># {inv.number}</div>
                  {inv.poRef && <div className="font-mono-num text-[11px] text-[#64748b]">Ref: {inv.poRef}</div>}
                </div>
              </div>

              {/* Bill To + Dates */}
              <div className={`grid gap-4 ${isThermal ? 'grid-cols-1' : 'sm:grid-cols-2'}`}>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#94a3b8]">{isQuote ? 'Prepared For' : 'Bill To'}</div>
                  <div className="mt-1 text-sm font-bold text-[#0f172a]">{inv.toName || 'Client Name'}</div>
                  {inv.toTaxId && (
                    <div className="font-mono-num text-[11px] font-semibold text-[#334155]">
                      {inv.toTaxLabel || 'Client PAN / VAT'}: {inv.toTaxId}
                    </div>
                  )}
                  <p className="mt-0.5 whitespace-pre-wrap text-xs leading-relaxed text-[#64748b]">{inv.toDetails}</p>
                </div>
                <div className={`space-y-1 text-xs ${isThermal ? '' : 'sm:text-right'}`}>
                  <div><span className="font-semibold text-[#94a3b8]">ISSUED:</span> <span className="font-mono-num text-[#0f172a]">{inv.issueDate}</span></div>
                  <div><span className="font-semibold text-[#94a3b8]">{isQuote ? 'VALID UNTIL:' : 'DUE:'}</span> <span className="font-mono-num text-[#0f172a]">{inv.dueDate}</span></div>
                  <div><span className="font-semibold text-[#94a3b8]">CURRENCY:</span> <span className="font-mono-num text-[#0f172a]">{inv.currency}</span></div>
                </div>
              </div>

              {/* Line Items Table */}
              <div className="print-table-wrap overflow-x-auto">
                <table className={`w-full border-collapse ${isThermal ? 'text-[11px]' : 'min-w-[380px] text-xs'}`}>
                  <thead>
                    <tr className="bg-[#f8fafc] text-[10px] font-bold uppercase tracking-wider text-[#64748b]">
                      {inv.showSerial && !isThermal && <th className="w-10 py-2.5 pl-3 text-left">S.N.</th>}
                      <th className={`py-2.5 text-left ${inv.showSerial && !isThermal ? '' : 'pl-3'}`}>Description</th>
                      <th className="py-2.5 text-right">Qty</th>
                      {!isThermal && <th className="py-2.5 text-right">Rate</th>}
                      <th className="py-2.5 pr-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#0f172a]/8">
                    {inv.items.map((it, idx) => {
                      const lines = String(it.desc || 'Service item').split('\n');
                      return (
                        <tr key={it.id} className="align-top">
                          {inv.showSerial && !isThermal && <td className="py-3 pl-3 font-mono-num text-[#64748b]">{idx + 1}</td>}
                          <td className={`py-3 pr-3 ${inv.showSerial && !isThermal ? '' : 'pl-3'}`}>
                            <div className="font-semibold text-[#0f172a]">{lines[0]}</div>
                            {!isThermal && lines.slice(1).map((l, i) => (
                              <div key={i} className="mt-0.5 text-[11px] text-[#64748b]">{l}</div>
                            ))}
                          </td>
                          <td className="py-3 text-right font-mono-num text-[#334155]">{it.qty}</td>
                          {!isThermal && <td className="py-3 text-right font-mono-num text-[#334155]">{formatMoney(it.rate, inv.currency)}</td>}
                          <td className="py-3 pr-3 text-right font-mono-num font-semibold text-[#0f172a]">
                            {formatMoney((Number(it.qty) || 0) * (Number(it.rate) || 0), inv.currency)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Amount in Words + Totals */}
              <div className={`grid gap-5 ${isThermal ? 'grid-cols-1' : 'sm:grid-cols-12 sm:items-start'}`}>
                <div className={`${isThermal ? '' : 'sm:col-span-6'}`}>
                  {inv.showWords && (
                    <div className="rounded-xl bg-[#f8fafc] p-3 text-[11px]">
                      <div className="text-[9.5px] font-bold uppercase tracking-wider text-[#94a3b8]">Amount in Words</div>
                      <div className="mt-1 font-medium text-[#0f172a]">{words}</div>
                    </div>
                  )}
                </div>
                <div className={`space-y-1.5 text-xs ${isThermal ? '' : 'sm:col-span-6'}`}>
                  <div className="flex justify-between text-[#64748b]">
                    <span>Subtotal</span>
                    <span className="font-mono-num text-[#0f172a]">{formatMoney(totals.subtotal, inv.currency)}</span>
                  </div>
                  {totals.discountAmt > 0 && (
                    <div className="flex justify-between text-[#64748b]">
                      <span>Discount ({inv.discountRate}%)</span>
                      <span className="font-mono-num text-rose-600">−{formatMoney(totals.discountAmt, inv.currency)}</span>
                    </div>
                  )}
                  {totals.taxAmt > 0 && (
                    <div className="flex justify-between text-[#64748b]">
                      <span>{inv.taxLabel || 'VAT'} ({inv.taxRate}%)</span>
                      <span className="font-mono-num text-[#0f172a]">{formatMoney(totals.taxAmt, inv.currency)}</span>
                    </div>
                  )}
                  <div className="mt-2 flex items-center justify-between rounded-xl bg-[#f2f9f6] px-3.5 py-2.5 text-sm font-bold">
                    <span className="text-[#0f172a]">Grand Total</span>
                    <span className="font-mono-num" style={{ color: inv.accent }}>{formatMoney(totals.total, inv.currency)}</span>
                  </div>
                </div>
              </div>

              {/* Payment, Notes & Authorized Signature */}
              {(inv.paymentDetails || inv.notes || inv.showSignature) && (
                <div className={`grid gap-5 border-t border-[#0f172a]/10 pt-5 text-xs ${isThermal ? 'grid-cols-1' : 'sm:grid-cols-12'}`}>
                  <div className={`space-y-3 ${isThermal ? '' : inv.showSignature ? 'sm:col-span-7' : 'sm:col-span-12'}`}>
                    {inv.paymentDetails && (
                      <div>
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[#94a3b8]">Payment Details</div>
                        <p className="mt-1 whitespace-pre-wrap leading-relaxed text-[#334155]">{inv.paymentDetails}</p>
                      </div>
                    )}
                    {inv.notes && (
                      <div>
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[#94a3b8]">Notes / Terms</div>
                        <p className="mt-1 whitespace-pre-wrap leading-relaxed text-[#64748b]">{inv.notes}</p>
                      </div>
                    )}
                  </div>
                  {inv.showSignature && !isThermal && (
                    <div className="flex flex-col items-center justify-end sm:col-span-5">
                      {inv.signatureDataUrl ? (
                        <img src={inv.signatureDataUrl} alt="Signature" className="mb-1 h-12 w-auto max-w-[160px] object-contain" />
                      ) : (
                        <div className="h-12" />
                      )}
                      <div className="w-44 border-t border-[#0f172a] pt-1.5 text-center">
                        <div className="text-[11px] font-bold text-[#0f172a]">{inv.signatureLabel || 'Authorized Signatory'}</div>
                        <div className="text-[10px] text-[#64748b]">For: {inv.fromName || 'Your Business'}</div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <FaqSection title="Invoice & Quotation FAQ" items={INVOICE_FAQS} />
    </div>
  );
}
