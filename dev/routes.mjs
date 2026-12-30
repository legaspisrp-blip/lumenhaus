// GitHub Pages has no rewrites. Give each public route its own index.html so links
// answer 200, and 404.html so anything deeper still loads the app.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
const lamps = ['corona', 'arc', 'drop', 'dune', 'pebble'].map((x) => `shop/${x}`);
const articles = ['one-ceiling-light', 'warm-and-cool-light', 'pendant-height', 'chandelier-in-a-low-room'].map((x) => `journal/${x}`);
const desks = ['contacts', 'pipeline', 'orders', 'invoices', 'spending', 'team', 'time-off', 'stock', 'automations', 'campaigns', 'clients'].map((x) => `crm/${x}`);
for (const r of ['halo', 'shop', ...lamps, 'about', 'journal', ...articles, 'services/design', 'services/installation', 'checkout', 'demo', 'case-study', 'crm', ...desks]) {
  mkdirSync(`dist/${r}`, { recursive: true });
  cpSync('dist/index.html', `dist/${r}/index.html`);
}
cpSync('dist/index.html', 'dist/404.html');
writeFileSync('dist/.nojekyll', '');
// The case study page shows the same pictures and video as the portfolio folder.
cpSync('portfolio/screenshots', 'dist/case', { recursive: true });
cpSync('portfolio/video-cover.jpg', 'dist/case/video-cover.jpg');
for (const f of ['tutorial.mp4', 'tutorial.vtt', 'tutorial-cover.jpg']) cpSync(`portfolio/${f}`, `dist/case/${f}`);
cpSync('portfolio/lumenhaus-walkthrough.mp4', 'dist/case/walkthrough.mp4');
