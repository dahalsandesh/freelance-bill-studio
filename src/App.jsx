import React, { useState } from 'react';
import { Link, NavLink, Route, Routes } from 'react-router-dom';
import { FileText, Menu, X } from 'lucide-react';
import Home from './pages/Home.jsx';
import InvoiceBuilder from './pages/InvoiceBuilder.jsx';
import RateCalculator from './pages/RateCalculator.jsx';
import ContractorCompare from './pages/ContractorCompare.jsx';
import { AboutPage, PrivacyPage } from './pages/InfoPages.jsx';

const NAV = [
  ['/invoice-generator', 'Invoice PDF'],
  ['/freelance-rate-calculator', 'Rate Calculator'],
  ['/1099-vs-w2-calculator', '1099 vs W-2'],
];

export default function App() {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-[#f7f6f2] text-[#0f172a]">
      <header className="no-print sticky top-0 z-40 border-b border-[#0f172a]/10 bg-[#f7f6f2]/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="inline-flex items-center gap-2 text-sm font-bold tracking-tight text-[#0f172a]">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#0f172a] text-white">
              <FileText size={14} />
            </span>
            <span>Freelance Bill Studio</span>
          </Link>

          <nav className="hidden items-center gap-1 sm:flex">
            {NAV.map(([to, label]) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    isActive ? 'bg-[#0f172a] text-white' : 'text-[#475569] hover:bg-black/5 hover:text-[#0f172a]'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#0f172a]/12 bg-white sm:hidden"
            aria-label="Toggle menu"
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>

        {open && (
          <div className="border-t border-[#0f172a]/10 bg-white px-4 py-3 sm:hidden">
            <div className="flex flex-col gap-1">
              {NAV.map(([to, label]) => (
                <Link
                  key={to}
                  to={to}
                  onClick={() => setOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-semibold text-[#0f172a] hover:bg-[#f1f5f9]"
                >
                  {label}
                </Link>
              ))}
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/invoice-generator" element={<InvoiceBuilder />} />
          <Route path="/invoice-template/:slug" element={<InvoiceBuilder />} />
          <Route path="/freelance-rate-calculator" element={<RateCalculator />} />
          <Route path="/rate-calculator/:country" element={<RateCalculator />} />
          <Route path="/1099-vs-w2-calculator" element={<ContractorCompare />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </main>

      <footer className="no-print border-t border-[#0f172a]/10 bg-white py-6 text-xs text-[#64748b]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6">
          <span>© {new Date().getFullYear()} Freelance Bill Studio · 100% browser-local tools.</span>
          <div className="flex flex-wrap gap-4 font-medium">
            <a href="https://paycheck.dahalsandesh.com.np" className="hover:text-[#0f172a]">Paycheck Studio</a>
            <a href="https://payoff.dahalsandesh.com.np" className="hover:text-[#0f172a]">Payoff Studio</a>
            <a href="https://pdf.dahalsandesh.com.np" className="hover:text-[#0f172a]">PDF Studio</a>
            <Link to="/about" className="hover:text-[#0f172a]">About</Link>
            <Link to="/privacy" className="hover:text-[#0f172a]">Privacy</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
