import fs from 'node:fs';
import path from 'node:path';

const BASE = 'https://freelance-bill-studio.dahalsandesh55.workers.dev';
const ROUTES = [
  '/',
  '/invoice-generator',
  '/freelance-rate-calculator',
  '/1099-vs-w2-calculator',
  '/invoice-template/web-developer',
  '/invoice-template/graphic-designer',
  '/invoice-template/consultant',
  '/invoice-template/photographer',
  '/invoice-template/video-editor',
  '/invoice-template/copywriter',
  '/invoice-template/contractor',
  '/rate-calculator/us',
  '/rate-calculator/uk',
  '/rate-calculator/canada',
  '/rate-calculator/australia',
  '/rate-calculator/eu',
  '/about',
  '/privacy',
];

const pubDir = path.resolve('public');
fs.mkdirSync(pubDir, { recursive: true });

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${ROUTES.map((r) => `  <url><loc>${BASE}${r}</loc><changefreq>monthly</changefreq><priority>${r === '/' ? '1.0' : '0.8'}</priority></url>`).join('\n')}
</urlset>
`;

fs.writeFileSync(path.join(pubDir, 'sitemap.xml'), xml);
fs.writeFileSync(path.join(pubDir, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${BASE}/sitemap.xml\n`);
console.log(`Generated sitemap.xml (${ROUTES.length} URLs) and robots.txt`);
