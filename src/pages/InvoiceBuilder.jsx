import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BookmarkPlus, Copy, Download, Eye, History, PenLine, Plus, Printer, RotateCcw, Trash2, Upload, UserPlus } from 'lucide-react';
import { ACCENT_SWATCHES, CURRENCIES, DOC_TYPES, TEMPLATES, formatMoney } from '../data/presets.js';
import { calcInvoiceTotals } from '../lib/calc.js';
import FaqSection from '../components/FaqSection.jsx';

const STORAGE_KEY = 'fbs_invoice_draft_v1';
const CLIENTS_KEY = 'fbs_clients_v1';
const HISTORY_KEY = 'fbs_history_v1';

const INVOICE_FAQS = [
  {
    q: 'Are my invoices or logo uploaded to a server?',
    a: 'No. Everything — your client addresses, line items, logo, saved clients, and invoice history — stays strictly inside your browser using localStorage. The PDF is generated directly in JavaScript using pdf-lib.',
  },
  {
    q: 'Is there a watermark or limit on how many PDFs I can download?',
    a: 'Never. You can generate unlimited invoices, quotes, and receipts with zero watermarks and no account required.',
  },
  {
    q: 'What is the difference between Download PDF and Print?',
    a: 'Download PDF creates a crisp, selectable-text A4 vector PDF file immediately. Print opens your browser print dialog so you can print straight to paper or choose US Letter.',
  },
];

function todayIso(addDays = 0) {
  const d = new Date(Date.now() + addDays * 86400_000);
  return d.toISOString().slice(0, 10);
}

function makeDefault(template = TEMPLATES[0]) {
  return {
    docType: 'INVOICE',
    number: 'INV-1001',
    issueDate: todayIso(0),
    dueDate: todayIso(14),
    currency: template.currency || 'USD',
    accent: '#047857',
    logoDataUrl: '',
    fromName: 'Northstar Studio LLC',
    fromDetails: '142 Market St, Austin, TX 78701\nhello@northstarstudio.example',
    toName: 'Harborview Retail Co.',
    toDetails: 'Accounts Payable\nap@harborview.example',
    items: template.items.map((it) => ({ ...it })),
    discountRate: 0,
    taxLabel: template.taxLabel || 'Tax',
    taxRate: template.taxRate || 0,
    paymentDetails: 'ACH / Wire Transfer\nRouting: 021000021 · Account: 000123456789\nReference: Invoice number',
    notes: template.notes || 'Payment due within 14 days. Thank you for your business.',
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
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return { ...makeDefault(), ...JSON.parse(raw) };
    } catch { /* ignore */ }
    return makeDefault();
  });
  const [mobileView, setMobileView] = useState('edit'); // 'edit' | 'preview'
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [clients, setClients] = useState(() => {
    try { return JSON.parse(localStorage.getItem(CLIENTS_KEY) || '[]'); } catch { return []; }
  });
  const [history, setHistory] = useState(() => {
    try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]'); } catch { return []; }
  });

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
        currency: activeTemplate.currency,
        taxLabel: activeTemplate.taxLabel,
        taxRate: activeTemplate.taxRate,
        items: activeTemplate.items.map((it) => ({ ...it })),
        notes: activeTemplate.notes,
      }));
    } else {
      document.title = 'Free Invoice PDF Generator — Freelance Bill Studio';
    }
  }, [activeTemplate]);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(inv)); } catch { /* ignore */ }
  }, [inv]);

  const totals = useMemo(
    () => calcInvoiceTotals(inv.items, inv.discountRate, inv.taxRate),
    [inv.items, inv.discountRate, inv.taxRate],
  );

  const flash = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2400);
  };

  const saveClient = () => {
    const name = String(inv.toName || '').trim();
    if (!name) return;
    setClients((prev) => {
      const rest = prev.filter((c) => c.name.toLowerCase() !== name.toLowerCase());
      return [{ name, details: inv.toDetails || '' }, ...rest].slice(0, 25);
    });
    flash(`Saved client "${name}" locally.`);
  };

  const saveSnapshot = () => {
    const id = `${inv.number}-${Date.now()}`;
    const snap = {
      id,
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

  const setField = (k, v) => setInv((prev) => ({ ...prev, [k]: v }));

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

  const handleLogo = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!/^image\/(png|jpeg|jpg)$/.test(file.type)) {
      setToast('Please upload a PNG or JPG logo.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setField('logoDataUrl', String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const nextNumber = () => {
    const m = String(inv.number || 'INV-1001').match(/^(.*?)(\d+)$/);
    if (m) {
      const next = String(Number(m[2]) + 1).padStart(m[2].length, '0');
      setField('number', `${m[1]}${next}`);
      setToast(`Incremented to ${m[1]}${next}`);
      setTimeout(() => setToast(''), 2000);
    }
  };

  const handlePdf = async () => {
    setExporting(true);
    try {
      const { downloadInvoicePdf } = await import('../lib/invoicePdf.js');
      await downloadInvoicePdf(inv, totals);
      setToast('Vector PDF downloaded — 100% browser-local.');
      setTimeout(() => setToast(''), 2500);
    } catch (err) {
      setToast(err.message || 'Could not generate PDF.');
    }
    setExporting(false);
  };

  return (
    <div className="space-y-6">
      {/* Page header + template selector */}
      <div className="no-print flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#047857]">
            100% Browser-Local · Zero Sign-Up · Zero Watermarks
          </p>
          <h1 className="font-serif-display mt-1 text-3xl text-[#0f172a] sm:text-4xl">
            {activeTemplate ? activeTemplate.title : 'Free Invoice & Quote Generator'}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[#64748b]">
            {activeTemplate
              ? activeTemplate.description
              : 'Draft clean invoices, quotes, or receipts side-by-side and export crisp vector PDFs. Drafts stay privately inside your browser.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setDrawerOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#0f172a]/15 bg-white px-3.5 py-2 text-xs font-semibold text-[#0f172a] transition hover:bg-[#f1f5f9]"
          >
            <History size={14} /> History ({history.length})
          </button>
          <button
            type="button"
            onClick={saveSnapshot}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#0f172a]/15 bg-white px-3.5 py-2 text-xs font-semibold text-[#0f172a] transition hover:bg-[#f1f5f9]"
          >
            <BookmarkPlus size={14} /> Save Draft
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#0f172a]/15 bg-white px-4 py-2 text-xs font-semibold text-[#0f172a] transition hover:bg-[#f1f5f9]"
          >
            <Printer size={14} /> Print
          </button>
          <button
            type="button"
            onClick={handlePdf}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#047857] px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#065f46] disabled:opacity-60"
          >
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

      {/* Collapsible local Invoice History panel */}
      {drawerOpen && (
        <div className="no-print rounded-2xl border border-[#0f172a]/10 bg-white p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <div className="text-xs font-bold uppercase tracking-wider text-[#0f172a]">
              Saved Invoices (browser-local)
            </div>
            <button type="button" onClick={() => setDrawerOpen(false)} className="text-xs font-semibold text-[#64748b] hover:text-[#0f172a]">
              Close
            </button>
          </div>
          {history.length === 0 ? (
            <p className="text-xs text-[#64748b]">No saved drafts yet. Click <strong>Save Draft</strong> above to track invoices and mark them Sent or Paid.</p>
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
                    <button
                      type="button"
                      onClick={() => cycleStatus(h.id)}
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        h.status === 'Paid' ? 'bg-emerald-100 text-emerald-800' : h.status === 'Sent' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {h.status}
                    </button>
                    <button
                      type="button"
                      onClick={() => { setInv(h.data); setDrawerOpen(false); flash(`Loaded ${h.number}`); }}
                      className="font-semibold text-[#047857] hover:underline"
                    >
                      Load
                    </button>
                    <button
                      type="button"
                      onClick={() => setHistory((prev) => prev.filter((x) => x.id !== h.id))}
                      className="text-rose-600 hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Mobile Edit / Preview switcher */}
      <div className="no-print grid grid-cols-2 rounded-xl bg-[#eae7e0] p-1 text-xs font-bold lg:hidden">
        <button
          type="button"
          onClick={() => setMobileView('edit')}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 ${mobileView === 'edit' ? 'bg-white text-[#0f172a] shadow-sm' : 'text-[#64748b]'}`}
        >
          <PenLine size={13} /> Edit
        </button>
        <button
          type="button"
          onClick={() => setMobileView('preview')}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 ${mobileView === 'preview' ? 'bg-white text-[#0f172a] shadow-sm' : 'text-[#64748b]'}`}
        >
          <Eye size={13} /> Preview PDF
        </button>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* LEFT: Editor */}
        <div className={`no-print min-w-0 space-y-5 rounded-2xl border border-[#0f172a]/10 bg-white p-4 sm:p-6 lg:col-span-5 ${mobileView === 'preview' ? 'hidden lg:block' : 'block'}`}>
          {/* Doc type + accent + currency */}
          <div className="grid min-w-0 grid-cols-2 gap-3">
            <label className="min-w-0 text-[11px] font-semibold text-[#475569]">
              Document Type
              <select value={inv.docType} onChange={(e) => setField('docType', e.target.value)} className="mt-1 h-9 w-full min-w-0 rounded-lg border border-[#0f172a]/15 bg-[#f8fafc] px-2.5 text-base sm:text-xs">
                {DOC_TYPES.map((dt) => <option key={dt} value={dt}>{dt}</option>)}
              </select>
            </label>
            <label className="min-w-0 text-[11px] font-semibold text-[#475569]">
              Currency
              <select value={inv.currency} onChange={(e) => setField('currency', e.target.value)} className="mt-1 h-9 w-full min-w-0 rounded-lg border border-[#0f172a]/15 bg-[#f8fafc] px-2.5 text-base sm:text-xs">
                {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
              </select>
            </label>
          </div>

          {/* Accent & Logo */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-y border-[#0f172a]/8 py-3">
            <div className="flex items-center gap-1.5">
              <span className="mr-1 text-[11px] font-semibold text-[#475569]">Color:</span>
              {ACCENT_SWATCHES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  title={s.label}
                  onClick={() => setField('accent', s.hex)}
                  className={`h-5 w-5 rounded-full transition ${inv.accent === s.hex ? 'ring-2 ring-[#0f172a] ring-offset-2' : 'opacity-80 hover:opacity-100'}`}
                  style={{ backgroundColor: s.hex }}
                />
              ))}
            </div>
            <div className="flex items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#0f172a]/15 bg-[#f8fafc] px-2.5 py-1 text-[11px] font-semibold text-[#334155] hover:bg-[#f1f5f9]">
                <Upload size={12} /> Logo
                <input type="file" accept="image/png,image/jpeg" onChange={handleLogo} className="hidden" />
              </label>
              {inv.logoDataUrl && (
                <button type="button" onClick={() => setField('logoDataUrl', '')} className="text-[11px] font-medium text-rose-600 hover:underline">
                  Remove
                </button>
              )}
            </div>
          </div>

          {/* Invoice # & Dates */}
          <div className="grid min-w-0 grid-cols-1 gap-2.5 sm:grid-cols-3">
            <label className="min-w-0 text-[11px] font-semibold text-[#475569]">
              <span className="flex items-center justify-between">
                Number
                <button type="button" onClick={nextNumber} title="Increment invoice number" className="text-[#047857] hover:underline">
                  <Copy size={11} />
                </button>
              </span>
              <input value={inv.number} onChange={(e) => setField('number', e.target.value)} className="mt-1 h-9 w-full min-w-0 rounded-lg border border-[#0f172a]/15 px-2.5 font-mono-num text-base sm:text-xs" />
            </label>
            <div className="grid grid-cols-2 gap-2.5 sm:col-span-2">
              <label className="min-w-0 text-[11px] font-semibold text-[#475569]">
                Issued
                <input type="date" value={inv.issueDate} onChange={(e) => setField('issueDate', e.target.value)} className="mt-1 h-9 w-full min-w-0 rounded-lg border border-[#0f172a]/15 px-2 text-sm sm:text-[11px]" />
              </label>
              <label className="min-w-0 text-[11px] font-semibold text-[#475569]">
                Due
                <input type="date" value={inv.dueDate} onChange={(e) => setField('dueDate', e.target.value)} className="mt-1 h-9 w-full min-w-0 rounded-lg border border-[#0f172a]/15 px-2 text-sm sm:text-[11px]" />
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 sm:col-span-3">
              <span className="text-[10px] font-semibold text-[#94a3b8]">Terms:</span>
              {[['Due on receipt', 0], ['Net 7', 7], ['Net 14', 14], ['Net 30', 30]].map(([lbl, days]) => (
                <button
                  key={lbl}
                  type="button"
                  onClick={() => {
                    const base = new Date(`${inv.issueDate || new Date().toISOString().slice(0, 10)}T00:00:00`);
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

          {/* From / Bill To */}
          <div className="grid min-w-0 gap-3 sm:grid-cols-2">
            <div className="min-w-0 space-y-1.5">
              <label className="block text-[11px] font-semibold text-[#475569]">From (Your Business)</label>
              <input value={inv.fromName} onChange={(e) => setField('fromName', e.target.value)} placeholder="Your name or LLC" className="h-9 w-full min-w-0 rounded-lg border border-[#0f172a]/15 px-2.5 text-base font-medium sm:text-xs" />
              <textarea rows={4} value={inv.fromDetails} onChange={(e) => setField('fromDetails', e.target.value)} placeholder="Address, email, tax ID / EIN" className="min-h-[84px] w-full min-w-0 resize-y rounded-lg border border-[#0f172a]/15 p-2 text-base leading-relaxed sm:text-[11.5px]" />
            </div>
            <div className="min-w-0 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-semibold text-[#475569]">Bill To (Client)</label>
                <button type="button" onClick={saveClient} className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#047857] hover:underline">
                  <UserPlus size={11} /> Save client
                </button>
              </div>
              {clients.length > 0 && (
                <select
                  defaultValue=""
                  onChange={(e) => {
                    const c = clients.find((x) => x.name === e.target.value);
                    if (c) setInv((prev) => ({ ...prev, toName: c.name, toDetails: c.details }));
                  }}
                  className="h-8 w-full min-w-0 rounded-lg border border-[#0f172a]/12 bg-[#f8fafc] px-2 text-[11px]"
                >
                  <option value="">Load saved client…</option>
                  {clients.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
                </select>
              )}
              <input value={inv.toName} onChange={(e) => setField('toName', e.target.value)} placeholder="Client company" className="h-9 w-full min-w-0 rounded-lg border border-[#0f172a]/15 px-2.5 text-base font-medium sm:text-xs" />
              <textarea rows={4} value={inv.toDetails} onChange={(e) => setField('toDetails', e.target.value)} placeholder="Client address / AP email" className="min-h-[84px] w-full min-w-0 resize-y rounded-lg border border-[#0f172a]/15 p-2 text-base leading-relaxed sm:text-[11.5px]" />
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
                <textarea rows={2} value={it.desc} onChange={(e) => updateItem(it.id, 'desc', e.target.value)} placeholder="Service or deliverable description" className="w-full rounded-lg border border-[#0f172a]/10 bg-white p-2 text-base sm:text-xs" />
                <div className="flex flex-wrap items-center gap-2">
                  <input type="number" min="0" step="any" value={it.qty} onChange={(e) => updateItem(it.id, 'qty', e.target.value)} placeholder="Qty" className="h-8 w-16 min-w-0 rounded-lg border border-[#0f172a]/12 bg-white px-2 font-mono-num text-base sm:w-20 sm:text-xs" />
                  <span className="text-xs text-[#94a3b8]">×</span>
                  <input type="number" min="0" step="any" value={it.rate} onChange={(e) => updateItem(it.id, 'rate', e.target.value)} placeholder="Rate" className="h-8 min-w-0 flex-1 rounded-lg border border-[#0f172a]/12 bg-white px-2 font-mono-num text-base sm:text-xs" />
                  <span className="font-mono-num text-xs font-semibold text-[#0f172a]">{formatMoney((Number(it.qty) || 0) * (Number(it.rate) || 0), inv.currency)}</span>
                  <button type="button" onClick={() => removeItem(it.id)} className="rounded p-1 text-[#94a3b8] hover:bg-rose-50 hover:text-rose-600" aria-label="Remove item">
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Discount & Tax */}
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
              <input type="number" min="0" max="50" step="any" value={inv.taxRate} onChange={(e) => setField('taxRate', e.target.value)} className="mt-1 h-9 w-full rounded-lg border border-[#0f172a]/15 px-2.5 font-mono-num text-base sm:text-xs" />
            </label>
          </div>

          {/* Payment & Notes */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <label className="text-[11px] font-semibold text-[#475569]">Payment Instructions</label>
              <div className="flex flex-wrap gap-1">
                {[
                  ['ACH', 'ACH / Bank Transfer\nRouting: 000000000 · Account: 0000000000\nReference: Invoice number'],
                  ['Zelle', 'Zelle: you@yourdomain.com\nMemo: Invoice number'],
                  ['Wise', 'Wise Tag / Email: you@yourdomain.com\nReference: Invoice number'],
                  ['PayPal', 'PayPal: paypal.me/yourname\nSelect Goods & Services or Bank'],
                ].map(([lbl, text]) => (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() => setField('paymentDetails', text)}
                    className="rounded-full border border-[#0f172a]/12 bg-[#f8fafc] px-2 py-0.5 text-[10px] font-semibold text-[#475569] hover:border-[#047857] hover:text-[#047857]"
                  >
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

        {/* RIGHT: Real A4 Paper Preview */}
        <div className={`lg:col-span-7 ${mobileView === 'edit' ? 'hidden lg:block' : 'block'}`}>
          <div className="print-sheet paper-shadow overflow-hidden rounded-2xl border border-[#0f172a]/10 bg-white">
            <div className="h-2 w-full" style={{ backgroundColor: inv.accent }} />
            <div className="space-y-7 p-6 sm:p-10">
              {/* Top row */}
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#0f172a]/10 pb-6">
                <div className="flex items-start gap-3">
                  {inv.logoDataUrl && (
                    <img src={inv.logoDataUrl} alt="Business logo" className="h-11 w-auto max-w-[110px] object-contain" />
                  )}
                  <div>
                    <div className="text-lg font-bold text-[#0f172a]">{inv.fromName || 'Your Business'}</div>
                    <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-[#64748b]">{inv.fromDetails}</p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-extrabold tracking-tight" style={{ color: inv.accent }}>{inv.docType}</div>
                  <div className="font-mono-num mt-0.5 text-xs text-[#64748b]"># {inv.number}</div>
                </div>
              </div>

              {/* Bill to + Dates */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#94a3b8]">Bill To</div>
                  <div className="mt-1 text-sm font-bold text-[#0f172a]">{inv.toName || 'Client Name'}</div>
                  <p className="mt-0.5 whitespace-pre-wrap text-xs leading-relaxed text-[#64748b]">{inv.toDetails}</p>
                </div>
                <div className="space-y-1 text-xs sm:text-right">
                  <div><span className="font-semibold text-[#94a3b8]">ISSUED:</span> <span className="font-mono-num text-[#0f172a]">{inv.issueDate}</span></div>
                  <div><span className="font-semibold text-[#94a3b8]">DUE:</span> <span className="font-mono-num text-[#0f172a]">{inv.dueDate}</span></div>
                  <div><span className="font-semibold text-[#94a3b8]">CURRENCY:</span> <span className="font-mono-num text-[#0f172a]">{inv.currency}</span></div>
                </div>
              </div>

              {/* Line items table */}
              <div className="overflow-x-auto">
                <table className="w-full min-w-[380px] border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#f8fafc] text-[10px] font-bold uppercase tracking-wider text-[#64748b]">
                      <th className="py-2.5 pl-3 text-left">Description</th>
                      <th className="py-2.5 text-right">Qty</th>
                      <th className="py-2.5 text-right">Rate</th>
                      <th className="py-2.5 pr-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#0f172a]/8">
                    {inv.items.map((it) => {
                      const lines = String(it.desc || 'Service item').split('\n');
                      return (
                        <tr key={it.id} className="align-top">
                          <td className="py-3 pl-3 pr-4">
                            <div className="font-semibold text-[#0f172a]">{lines[0]}</div>
                            {lines.slice(1).map((l, i) => (
                              <div key={i} className="mt-0.5 text-[11px] text-[#64748b]">{l}</div>
                            ))}
                          </td>
                          <td className="py-3 text-right font-mono-num text-[#334155]">{it.qty}</td>
                          <td className="py-3 text-right font-mono-num text-[#334155]">{formatMoney(it.rate, inv.currency)}</td>
                          <td className="py-3 pr-3 text-right font-mono-num font-semibold text-[#0f172a]">
                            {formatMoney((Number(it.qty) || 0) * (Number(it.rate) || 0), inv.currency)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Totals */}
              <div className="ml-auto w-full max-w-[260px] space-y-1.5 text-xs">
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
                    <span>{inv.taxLabel || 'Tax'} ({inv.taxRate}%)</span>
                    <span className="font-mono-num text-[#0f172a]">{formatMoney(totals.taxAmt, inv.currency)}</span>
                  </div>
                )}
                <div className="mt-2 flex items-center justify-between rounded-xl bg-[#f2f9f6] px-3.5 py-2.5 text-sm font-bold">
                  <span className="text-[#0f172a]">Total Due</span>
                  <span className="font-mono-num" style={{ color: inv.accent }}>{formatMoney(totals.total, inv.currency)}</span>
                </div>
              </div>

              {/* Payment & Notes */}
              {(inv.paymentDetails || inv.notes) && (
                <div className="grid gap-4 border-t border-[#0f172a]/10 pt-5 text-xs sm:grid-cols-2">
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
              )}
            </div>
          </div>
        </div>
      </div>

      <FaqSection title="Invoice Generator FAQ" items={INVOICE_FAQS} />
    </div>
  );
}
