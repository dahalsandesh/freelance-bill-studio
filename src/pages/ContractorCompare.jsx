import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { formatMoney } from '../data/presets.js';
import { calcContractorVsW2 } from '../lib/calc.js';
import FaqSection from '../components/FaqSection.jsx';

const COMP_FAQS = [
  {
    q: 'What is the employer half of FICA?',
    a: 'In the US, W-2 employers pay 6.2% Social Security (up to the annual wage cap) plus 1.45% Medicare — 7.65% total — on top of your salary. As a 1099 contractor you pay both halves (15.3% self-employment tax).',
  },
  {
    q: 'Is there a quick rule of thumb for converting W-2 salary to 1099 hourly?',
    a: 'Divide your target annual salary by 1,000 for a quick high-level estimate (e.g., $110,000 salary ≈ $110/hr including margin & unbilled gaps), or use this calculator to model your exact benefits and PTO.',
  },
  {
    q: 'Does this include the QBI 20% deduction or Solo 401(k)?',
    a: 'No — those can make contracting more tax-advantaged depending on your filing status and income level. Always confirm final tax decisions with a licensed CPA.',
  },
];

export default function ContractorCompare() {
  const [salary, setSalary] = useState(110000);
  const [bonusPct, setBonusPct] = useState(8);
  const [employerMatchPct, setEmployerMatchPct] = useState(4);
  const [healthEmployer, setHealthEmployer] = useState(7200);
  const [ptoDays, setPtoDays] = useState(20);
  const [holidays, setHolidays] = useState(10);
  const [contractorRate, setContractorRate] = useState(78);
  const [overheadYear, setOverheadYear] = useState(4200);

  useEffect(() => {
    document.title = '1099 Contractor vs. W-2 Employee Calculator — Freelance Bill Studio';
  }, []);

  const res = useMemo(
    () => calcContractorVsW2({ salary, bonusPct, employerMatchPct, healthEmployer, ptoDays, holidays, contractorRate, overheadYear }),
    [salary, bonusPct, employerMatchPct, healthEmployer, ptoDays, holidays, contractorRate, overheadYear],
  );

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#047857]">US Compensation Comparison</p>
        <h1 className="font-serif-display mt-1 text-3xl text-[#0f172a] sm:text-4xl">
          1099 Contractor vs. W-2 Employee
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-[#64748b]">
          Don’t just divide a salary by 2,080 hours. Compare employer-paid FICA, health insurance, 401(k) match, paid time off, and contractor overhead to find your true break-even rate.
        </p>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className="space-y-4 rounded-2xl border border-[#0f172a]/10 bg-white p-6 lg:col-span-6">
          <div className="text-xs font-bold uppercase tracking-wider text-[#0f172a]">W-2 Job Offer</div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-[#475569]">
              Base Salary ($/yr)
              <input type="number" step="1000" value={salary} onChange={(e) => setSalary(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-[#0f172a]/15 px-3 font-mono-num text-base sm:text-sm" />
            </label>
            <label className="text-xs font-semibold text-[#475569]">
              Annual Bonus (%)
              <input type="number" step="1" value={bonusPct} onChange={(e) => setBonusPct(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-[#0f172a]/15 px-3 font-mono-num text-base sm:text-sm" />
            </label>
            <label className="text-xs font-semibold text-[#475569]">
              401(k) Match (%)
              <input type="number" step="0.5" value={employerMatchPct} onChange={(e) => setEmployerMatchPct(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-[#0f172a]/15 px-3 font-mono-num text-base sm:text-sm" />
            </label>
            <label className="text-xs font-semibold text-[#475569]">
              Employer Health ($/yr)
              <input type="number" step="200" value={healthEmployer} onChange={(e) => setHealthEmployer(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-[#0f172a]/15 px-3 font-mono-num text-base sm:text-sm" />
            </label>
            <label className="text-xs font-semibold text-[#475569]">
              Paid Vacation / Sick Days
              <input type="number" value={ptoDays} onChange={(e) => setPtoDays(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-[#0f172a]/15 px-3 font-mono-num text-base sm:text-sm" />
            </label>
            <label className="text-xs font-semibold text-[#475569]">
              Paid Public Holidays
              <input type="number" value={holidays} onChange={(e) => setHolidays(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-[#0f172a]/15 px-3 font-mono-num text-base sm:text-sm" />
            </label>
          </div>

          <div className="border-t border-[#0f172a]/10 pt-4">
            <div className="mb-3 text-xs font-bold uppercase tracking-wider text-[#047857]">1099 Contractor Offer</div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-semibold text-[#475569]">
                Contractor Hourly Rate ($/hr)
                <input type="number" step="1" value={contractorRate} onChange={(e) => setContractorRate(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-[#0f172a]/15 px-3 font-mono-num text-base sm:text-sm" />
              </label>
              <label className="text-xs font-semibold text-[#475569]">
                Annual Software / Insurance ($)
                <input type="number" step="200" value={overheadYear} onChange={(e) => setOverheadYear(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-[#0f172a]/15 px-3 font-mono-num text-base sm:text-sm" />
              </label>
            </div>
          </div>
          <p className="rounded-xl bg-[#f8fafc] p-3 text-[11px] leading-relaxed text-[#64748b]">
            Planning estimate only (does not model state taxes, QBI 20% deduction, or Solo 401(k) limits). Always confirm with a licensed CPA.
          </p>
        </div>

        <div className="space-y-4 lg:col-span-6">
          <div className="rounded-2xl bg-[#0f172a] p-6 text-white paper-shadow">
            <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-400">True Break-Even 1099 Rate</div>
            <div className="font-mono-num mt-1 text-5xl font-bold">
              {formatMoney(res.breakEvenHourly, 'USD')}
              <span className="text-lg font-medium text-white/60">/hr</span>
            </div>
            <p className="mt-2 text-xs text-white/75">
              Across <strong className="font-mono-num text-white">{res.billableHours.toLocaleString()}</strong> billable hrs/yr (after {ptoDays} PTO + {holidays} holidays).
            </p>
          </div>

          <div className={`rounded-2xl border p-5 ${res.delta >= 0 ? 'border-emerald-200 bg-emerald-50 text-emerald-950' : 'border-amber-200 bg-amber-50 text-amber-950'}`}>
            <div className="text-xs font-bold uppercase tracking-wider">
              {res.wins} comes out ahead by
            </div>
            <div className="font-mono-num mt-1 text-2xl font-bold">
              {formatMoney(Math.abs(res.delta), 'USD')} / year
            </div>
            <p className="mt-1 text-xs opacity-85">
              {res.delta >= 0
                ? `At ${formatMoney(contractorRate, 'USD')}/hr, contracting beats this W-2 offer even after benefits & employer FICA.`
                : `At ${formatMoney(contractorRate, 'USD')}/hr, this W-2 offer beats contracting once benefits & unpaid days off are counted.`}
            </p>
          </div>

          <div className="rounded-2xl border border-[#0f172a]/10 bg-white p-5">
            <div className="mb-3 text-xs font-bold text-[#0f172a]">Hidden Value in W-2 Package</div>
            <div className="divide-y divide-[#0f172a]/8 text-xs">
              {[
                ['Base + Bonus', formatMoney(Number(salary) + res.bonus, 'USD')],
                ['Employer 401(k) Match', formatMoney(res.match, 'USD')],
                ['Employer Health Insurance', formatMoney(healthEmployer, 'USD')],
                ['Employer Half of FICA (7.65%)', formatMoney(res.employerFica, 'USD')],
                ['True Total W-2 Comp', formatMoney(res.totalW2Comp, 'USD')],
                ['1099 Gross Billing', formatMoney(res.contractorGross, 'USD')],
              ].map(([k, v], i) => (
                <div key={k} className={`flex justify-between py-2 ${i === 4 ? 'font-bold text-[#0f172a]' : 'text-[#475569]'}`}>
                  <span>{k}</span>
                  <span className="font-mono-num text-[#0f172a]">{v}</span>
                </div>
              ))}
            </div>
          </div>

          <Link to="/invoice-generator" className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#047857] py-3 text-sm font-bold text-white transition hover:bg-[#065f46]">
            Create a 1099 Invoice PDF <ArrowRight size={15} />
          </Link>
        </div>
      </div>

      <FaqSection title="1099 vs. W-2 FAQ" items={COMP_FAQS} />
    </div>
  );
}
