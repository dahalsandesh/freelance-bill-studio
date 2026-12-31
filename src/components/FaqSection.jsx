import React, { useEffect } from 'react';
import { ChevronDown } from 'lucide-react';

export default function FaqSection({ title = 'Frequently Asked Questions', items = [] }) {
  useEffect(() => {
    if (!items.length) return undefined;
    const id = 'fbs-faq-jsonld';
    let el = document.getElementById(id);
    if (!el) {
      el = document.createElement('script');
      el.type = 'application/ld+json';
      el.id = id;
      document.head.appendChild(el);
    }
    el.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: items.map((q) => ({
        '@type': 'Question',
        name: q.q,
        acceptedAnswer: { '@type': 'Answer', text: q.a },
      })),
    });
    return () => {
      if (el?.parentNode) el.parentNode.removeChild(el);
    };
  }, [items]);

  if (!items.length) return null;

  return (
    <section className="no-print border-t border-[#0f172a]/10 pt-10">
      <h2 className="text-lg font-bold text-[#0f172a]">{title}</h2>
      <div className="mt-4 divide-y divide-[#0f172a]/10 rounded-2xl border border-[#0f172a]/10 bg-white">
        {items.map((item) => (
          <details key={item.q} className="group px-5 py-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-[#0f172a]">
              <span>{item.q}</span>
              <ChevronDown size={15} className="shrink-0 text-[#64748b] transition group-open:rotate-180" />
            </summary>
            <p className="mt-2.5 text-sm leading-relaxed text-[#475569]">{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
