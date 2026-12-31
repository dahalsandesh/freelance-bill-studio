import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';

export function AboutPage() {
  useEffect(() => {
    document.title = 'About — Freelance Bill Studio';
  }, []);

  return (
    <div className="mx-auto max-w-2xl space-y-5 rounded-2xl border border-[#0f172a]/10 bg-white p-6 sm:p-10">
      <h1 className="font-serif-display text-3xl text-[#0f172a]">About Freelance Bill Studio</h1>
      <p className="text-sm leading-relaxed text-[#475569]">
        Freelance Bill Studio is a collection of fast, free, privacy-first financial tools built for independent professionals, designers, developers, and consultants.
      </p>
      <p className="text-sm leading-relaxed text-[#475569]">
        Unlike bloated invoicing SaaS products that force account creation, lock your drafts, or stamp watermarks on PDFs, every calculation and PDF export here runs <strong>100% locally inside your web browser</strong>.
      </p>
      <p className="text-xs leading-relaxed text-[#64748b]">
        Disclaimer: All rate and tax calculators provide planning estimates only and do not constitute tax, legal, or accounting advice. Please consult a qualified CPA or tax advisor for official filings.
      </p>
      <div className="pt-2">
        <Link to="/invoice-generator" className="text-sm font-bold text-[#047857] hover:underline">
          ← Back to Invoice Generator
        </Link>
      </div>
    </div>
  );
}

export function PrivacyPage() {
  useEffect(() => {
    document.title = 'Privacy Policy — Freelance Bill Studio';
  }, []);

  return (
    <div className="mx-auto max-w-2xl space-y-4 rounded-2xl border border-[#0f172a]/10 bg-white p-6 text-sm leading-relaxed text-[#475569] sm:p-10">
      <h1 className="font-serif-display text-3xl text-[#0f172a]">Privacy Policy</h1>
      <p><strong>Zero server uploads.</strong> Every invoice field, client address, uploaded logo image, and calculation stays strictly inside your browser’s local memory and <code>localStorage</code>.</p>
      <p>We do not require accounts, do not store copies of your invoices, and do not sell personal information.</p>
      <p>You can clear all saved drafts at any time by clicking <em>Reset draft</em> or clearing your browser’s site data.</p>
      <p className="text-xs text-[#64748b]">Last updated: December 2026.</p>
      <div className="pt-2">
        <Link to="/" className="text-sm font-bold text-[#047857] hover:underline">
          ← Back to Home
        </Link>
      </div>
    </div>
  );
}
