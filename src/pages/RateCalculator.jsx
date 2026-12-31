import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { CURRENCIES, RATE_COUNTRIES, formatMoney } from '../data/presets.js';

export default function RateCalculator() {
  const { country } = useParams();
  const preset = useMemo(() => RATE_COUNTRIES.find((c) => c.slug === country) || RATE_COUNTRIES[0], [country]);

  const [currency, setCurrency] = useState(preset.currency);
  const [targetNet, setTargetNet] = useState(preset.targetNet);
  const [taxPct, setTaxPct] = useState(preset.taxPct);
  const [monthlyExpenses, setMonthlyExpenses] = useState(preset.monthlyExpenses);
  const [healthMonthly, setHealthMonthly] = useState(preset.healthMonthly);
  const [billableHrsWk, setBillableHrsWk] = useState(preset.billableHoursPerWeek);
  const [weeksOff, setWeeksOff] = useState(preset.weeksOff);
  const [profitMargin, setProfitMargin] = useState(15);

  useEffect(() => {
    setCurrency(preset.currency);
    setTargetNet(preset.targetNet);
    setTaxPct(preset.taxPct);
    setMonthlyExpenses(preset.monthlyExpenses);
    setHealthMonthly(preset.healthMonthly);
    setBillableHrsWk(preset.billableHoursPerWeek);
    setWeeksOff(preset.weeksOff);
    document.title = `Freelance Rate Calculator (${preset.name}) — Freelance Bill Studio`;
  }, [preset]);

  const calc = useMemo(() => {
    const annualExpenses = (Number(monthlyExpenses) || 0) * 12;
    const annualHealth = (Number(healthMonthly) || 0) * 12;
    const netTarget = Number(targetNet) || 0;
    const taxRate = Math.min(0.65, Math.max(0, (Number(taxPct) || 0) / 100));
    const preTaxIncome = netTarget / (1 - taxRate);
    const taxReserve = preTaxIncome - netTarget;
    const breakEvenGross = preTaxIncome + annualExpenses + annualHealth;
    const billableWeeks = Math.max(1, 52 - (Number(weeksOff) || 0));
    const billableHoursYear = Math.max(1, billableWeeks * (Number(billableHrsWk) || 1));
    const minHourly = breakEvenGross / billableHoursYear;
    const recommendedHourly = minHourly * (1 + (Number(profitMargin) || 0) / 100);
    return {
      annualExpenses,
      annualHealth,
      taxReserve,
      breakEvenGross,
      billableHoursYear,
      minHourly,
      recommendedHourly,
      dayRate: recommendedHourly * 8,
      sprintRate: recommendedHourly * 40,
      monthlyGross: (recommendedHourly * billableHoursYear) / 12,
    };
  }, [targetNet, taxPct, monthlyExpenses, healthMonthly, billableHrsWk, weeksOff, profitMargin]);

  const segTotal = Math.max(1, Number(targetNet) + calc.taxReserve + calc.annualExpenses + calc.annualHealth);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#047857]">Pricing Math · Instant Estimates</p>
        <h1 className="font-serif-display mt-1 text-3xl text-[#0f172a] sm:text-4xl">
          Freelance Hourly &amp; Day-Rate Calculator
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-[#64748b]">
          Work backward from your real desired take-home income — factoring unbilled weeks off, overhead, health insurance, and tax reserve.
        </p>
      </div>

      {/* Country pills */}
      <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-1">
        {RATE_COUNTRIES.map((c) => (
          <Link
            key={c.slug}
            to={`/rate-calculator/${c.slug}`}
            className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
              preset.slug === c.slug
                ? 'border-[#0f172a] bg-[#0f172a] text-white'
                : 'border-[#0f172a]/12 bg-white text-[#334155] hover:border-[#047857]'
            }`}
          >
            {c.name}
          </Link>
        ))}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* Inputs */}
        <div className="space-y-4 rounded-2xl border border-[#0f172a]/10 bg-white p-6 lg:col-span-6">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-[#334155]">
              Currency
              <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-[#0f172a]/15 px-3 text-base sm:text-sm">
                {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
              </select>
            </label>
            <label className="text-xs font-semibold text-[#334155]">
              Target Annual Take-Home (Net)
              <input type="number" min="0" step="1000" value={targetNet} onChange={(e) => setTargetNet(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-[#0f172a]/15 px-3 font-mono-num text-base sm:text-sm" />
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-[#334155]">
              Effective Tax Buffer ({taxPct}%)
              <input type="range" min="0" max="55" value={taxPct} onChange={(e) => setTaxPct(e.target.value)} className="mt-2 w-full accent-[#047857]" />
            </label>
            <label className="text-xs font-semibold text-[#334155]">
              Safety / Profit Margin ({profitMargin}%)
              <input type="range" min="0" max="45" value={profitMargin} onChange={(e) => setProfitMargin(e.target.value)} className="mt-2 w-full accent-[#0f172a]" />
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-[#334155]">
              Monthly Software &amp; Overhead
              <input type="number" min="0" step="50" value={monthlyExpenses} onChange={(e) => setMonthlyExpenses(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-[#0f172a]/15 px-3 font-mono-num text-base sm:text-sm" />
            </label>
            <label className="text-xs font-semibold text-[#334155]">
              Monthly Health / Benefits
              <input type="number" min="0" step="50" value={healthMonthly} onChange={(e) => setHealthMonthly(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-[#0f172a]/15 px-3 font-mono-num text-base sm:text-sm" />
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-[#334155]">
              Billable Hours / Week ({billableHrsWk}h)
              <input type="range" min="5" max="45" value={billableHrsWk} onChange={(e) => setBillableHrsWk(e.target.value)} className="mt-2 w-full accent-[#047857]" />
            </label>
            <label className="text-xs font-semibold text-[#334155]">
              Weeks Off / Year ({weeksOff} wks)
              <input type="range" min="0" max="16" value={weeksOff} onChange={(e) => setWeeksOff(e.target.value)} className="mt-2 w-full accent-[#0f172a]" />
            </label>
          </div>

          <p className="rounded-xl bg-[#f8fafc] p-3 text-[11px] leading-relaxed text-[#64748b]">{preset.note}</p>
        </div>

        {/* Outputs */}
        <div className="space-y-4 lg:col-span-6">
          <div className="rounded-2xl bg-[#0f172a] p-6 text-white paper-shadow">
            <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-400">Recommended Hourly Rate</div>
            <div className="font-mono-num mt-1 text-5xl font-bold tracking-tight">
              {formatMoney(calc.recommendedHourly, currency)}
              <span className="text-lg font-medium text-white/60">/hr</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-xs text-white/75">
              <span>Floor (break-even): <strong className="font-mono-num text-white">{formatMoney(calc.minHourly, currency)}/hr</strong></span>
              <span>Billable hrs/yr: <strong className="font-mono-num text-white">{calc.billableHoursYear.toLocaleString()}</strong></span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {[
              ['Day Rate (8h)', formatMoney(calc.dayRate, currency)],
              ['Weekly (40h)', formatMoney(calc.sprintRate, currency)],
              ['Avg Monthly', formatMoney(calc.monthlyGross, currency)],
            ].map(([label, val]) => (
              <div key={label} className="rounded-2xl border border-[#0f172a]/10 bg-white p-4">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748b]">{label}</div>
                <div className="font-mono-num mt-1 text-base font-bold text-[#0f172a] sm:text-lg">{val}</div>
              </div>
            ))}
          </div>

          {/* Annual breakdown bar */}
          <div className="rounded-2xl border border-[#0f172a]/10 bg-white p-5">
            <div className="mb-3 text-xs font-bold text-[#0f172a]">Annual Break-Even Revenue Breakdown</div>
            <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-[#f1f5f9]">
              <div className="bg-[#047857]" style={{ width: `${(Number(targetNet) / segTotal) * 100}%` }} />
              <div className="bg-[#b45309]" style={{ width: `${(calc.taxReserve / segTotal) * 100}%` }} />
              <div className="bg-[#0f172a]" style={{ width: `${(calc.annualHealth / segTotal) * 100}%` }} />
              <div className="bg-[#94a3b8]" style={{ width: `${(calc.annualExpenses / segTotal) * 100}%` }} />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
              {[
                ['Net Take-Home', formatMoney(targetNet, currency), 'bg-[#047857]'],
                ['Tax Reserve', formatMoney(calc.taxReserve, currency), 'bg-[#b45309]'],
                ['Health / Benefits', formatMoney(calc.annualHealth, currency), 'bg-[#0f172a]'],
                ['Software & Overhead', formatMoney(calc.annualExpenses, currency), 'bg-[#94a3b8]'],
              ].map(([l, v, c]) => (
                <div key={l} className="flex items-center justify-between rounded-lg bg-[#f8fafc] px-3 py-2">
                  <span className="inline-flex items-center gap-1.5 text-[#475569]">
                    <span className={`h-2.5 w-2.5 rounded-full ${c}`} /> {l}
                  </span>
                  <strong className="font-mono-num text-[#0f172a]">{v}</strong>
                </div>
              ))}
            </div>
          </div>

          <Link to="/invoice-generator" className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#047857] py-3 text-sm font-bold text-white transition hover:bg-[#065f46]">
            Bill at this rate — Open Invoice Generator <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </div>
  );
}
