# Freelance Bill Studio

Fast, private, 100% browser-local financial tools built for freelancers, studios, and independent contractors in the US, UK, Canada, Australia, and EU:

- **Free Invoice & Quote PDF Generator** — live A4 preview, custom PNG/JPG logo upload, 5 color swatches, 7 currencies, tax/discount math, 7 profession templates, and real vector PDF download via `pdf-lib` (no watermarks, no signup).
- **Freelance Hourly & Day-Rate Calculator** — country presets (`US`, `UK`, `Canada`, `Australia`, `EU`), tax buffer, overhead, health benefits, unbilled weeks off, and revenue breakdown bar.
- **1099 Contractor vs. W-2 Employee Comparator** — true break-even hourly rate factoring employer FICA, 401(k) match, health insurance, PTO, and contractor overhead.

## Local Development

```bash
npm install
npm run dev
```

## Build & Deploy (Cloudflare Workers Static Assets)

```bash
npm run build
npx wrangler deploy
```
