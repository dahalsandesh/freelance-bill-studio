import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calculator, FileText, Lock, Scale } from 'lucide-react';
import { RATE_COUNTRIES, TEMPLATES } from '../data/presets.js';

export default function Home() {
  useEffect(() => {
    document.title = 'Freelance Bill Studio — Free Invoice PDF Generator & Rate Calculator';
  }, []);

  return (
    <div className="space-y-14">
      {/* Crisp editorial hero */}
      <section className="pt-4 sm:pt-8">
        <div className="max-w-3xl space-y-4">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#047857]/20 bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-[#047857]">
            <Lock size={12} /> 100% browser-local · No signup · No watermarks
          </span>
          <h1 className="font-serif-display text-4xl leading-[1.06] text-[#0f172a] sm:text-6xl">
            Invoice cleanly. Price your work profitably.
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-[#475569]">
            Three fast, private financial tools for freelancers, studios, and independent contractors in the US, UK, Canada, Australia, and EU. Export crisp vector PDFs without creating an account.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link to="/invoice-generator" className="inline-flex items-center gap-2 rounded-full bg-[#047857] px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#065f46]">
              Create Free Invoice <ArrowRight size={15} />
            </Link>
            <Link to="/freelance-rate-calculator" className="inline-flex items-center gap-2 rounded-full border border-[#0f172a]/15 bg-white px-6 py-3 text-sm font-semibold text-[#0f172a] transition hover:bg-[#f1f5f9]">
              Calculate Hourly Rate
            </Link>
          </div>
        </div>
      </section>

      {/* 3 Core Tools */}
      <section className="grid gap-5 md:grid-cols-3">
        {[
          {
            to: '/invoice-generator',
            Icon: FileText,
            kicker: 'Vector PDF Export',
            title: 'Invoice & Quote Generator',
            desc: 'Live A4 preview, custom logo upload, tax/discount math, 7 currencies, and instant crisp PDF download with zero watermark.',
            cta: 'Open Generator',
          },
          {
            to: '/freelance-rate-calculator',
            Icon: Calculator,
            kicker: 'Pricing Strategy',
            title: 'Freelance Rate Calculator',
            desc: 'Work backward from desired take-home pay, unbilled vacation weeks, health costs, overhead, and tax reserve.',
            cta: 'Calculate Rate',
          },
          {
            to: '/1099-vs-w2-calculator',
            Icon: Scale,
            kicker: 'US Job Offers',
            title: '1099 vs. W-2 Comparator',
            desc: 'Compare full-time salary + 401(k) match + health + PTO against any contractor hourly rate to find your true break-even.',
            cta: 'Compare Offers',
          },
        ].map(({ to, Icon, kicker, title, desc, cta }) => (
          <Link
            key={to}
            to={to}
            className="group flex flex-col justify-between rounded-2xl border border-[#0f172a]/10 bg-white p-6 transition hover:-translate-y-0.5 hover:border-[#047857]/40 hover:shadow-lg"
          >
            <div>
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#f1f5f9] text-[#0f172a] group-hover:bg-[#047857] group-hover:text-white">
                <Icon size={19} />
              </div>
              <div className="mt-4 text-[10px] font-bold uppercase tracking-[0.16em] text-[#047857]">{kicker}</div>
              <h2 className="mt-1 text-lg font-bold text-[#0f172a]">{title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#64748b]">{desc}</p>
            </div>
            <div className="mt-5 inline-flex items-center gap-1 text-xs font-bold text-[#0f172a] group-hover:text-[#047857]">
              {cta} <ArrowRight size={13} />
            </div>
          </Link>
        ))}
      </section>

      {/* Profession Invoice Templates */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-[#0f172a]">Ready-Made Invoice Templates</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {TEMPLATES.map((t) => (
            <Link
              key={t.slug}
              to={`/invoice-template/${t.slug}`}
              className="rounded-xl border border-[#0f172a]/10 bg-white px-4 py-3.5 text-sm font-semibold text-[#0f172a] transition hover:border-[#047857] hover:text-[#047857]"
            >
              {t.label} Invoice
              <span className="mt-0.5 block text-[11px] font-normal text-[#64748b]">Pre-filled line items &amp; terms</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Country Rate Presets */}
      <section className="space-y-4 border-t border-[#0f172a]/10 pt-10">
        <h2 className="text-lg font-bold text-[#0f172a]">Freelance Rate Calculators by Country</h2>
        <div className="flex flex-wrap gap-2">
          {RATE_COUNTRIES.map((c) => (
            <Link
              key={c.slug}
              to={`/rate-calculator/${c.slug}`}
              className="rounded-full border border-[#0f172a]/12 bg-white px-4 py-2 text-xs font-semibold text-[#334155] transition hover:border-[#047857] hover:text-[#047857]"
            >
              {c.name}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
